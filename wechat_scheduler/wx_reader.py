"""微信聊天记录本地读取（wechatauto-replica WeChatDB，SQLCipher 本地解密）。

隐私边界：消息只从本机微信数据目录读取，经服务端 API 返回给管理页；
除用户自行配置的 AI 接口外，不经过任何第三方。
依赖 wechatauto-replica（可选安装；未装时给出明确中文错误，不影响其它功能）。
"""

import html as _html
import os
import re
import sys
import threading
import time
from datetime import datetime

_lock = threading.Lock()
_db = None
_last_db = [None]  # 最近一次成功构造的实例：_db 被重置后仍能定位其 workdir 清缓存
_nick_cache = {}
_disp_cache = {}   # 严格昵称解析缓存（只缓存查得到的，避免一次撕裂把「查不到」固化）
_self_cache = [None]  # 本人 (wxid, 显示名)；None = 尚未取

# ---- 发言人身份判定（微信 4.x 真机结论）----
# 群聊消息在库内的 content 形如「发送者账号:\n真实正文」，这个前缀在微信界面上并
# 不显示；而上游 _msg_row_to_dict 的 sender_username 走 message_resource.db
# SenderName2Id 的 rowid 取号，消息按库分片各有一套编号，跨片必然串号（真机 2139 条
# 群消息验证：同一 sender_id 在不同分片解析成完全不同的人，且解析出来的人多数根本不
# 在该群成员表里，本人消息更是被统一打成会话名）。所以：发言人一律以 content 前缀为
# 准（前缀就是发送者账号），sender_username 仅在命中会话名册时才当弱回退，本人由
# sender_id==2 判定。
_SENDER_PREFIX = re.compile(r"^([A-Za-z0-9_\-@\.]{2,64}):[ \t]?\n")
_SELF_SENDER_ID = "2"

# 引用/卡片/撤回类消息的 content 是微信协议 XML（<msgsource>/<appmsg>/<refermsg>…），
# 直接进预览与 AI 语料会全是标签噪音；提取其中的 <title>/<content> 语义文本代替。
# 注意存在「提取出的 content 仍是转义过的 XML」的嵌套情况，需 unescape 后迭代处理（最多 3 层）。
_XML_HINT = re.compile(r"<\?xml|<(msg|msgsource|appmsg|refermsg|title|content|img|body)\b", re.I)
_TAG_TITLE = re.compile(r"<title>(.*?)</title>", re.S | re.I)
_TAG_CONTENT = re.compile(r"<content>(.*?)</content>", re.S | re.I)


def _extract_semantic(c):
    """从一层协议 XML 中取 title/content 语义文本；纯噪音返回 []。"""
    parts = []
    titles = [t.strip() for t in _TAG_TITLE.findall(c) if t.strip()]
    if titles:
        parts.append(titles[-1])
    for x in _TAG_CONTENT.findall(c):
        x = x.strip()
        if x and x not in parts:
            parts.append(x)
    return parts


def _deep_unescape(s):
    """反复 unescape 直到稳定（真机存在 &amp;lt; 双重转义），最多 3 轮。"""
    for _ in range(3):
        u = _html.unescape(s)
        if u == s:
            break
        s = u
    return s


def clean_content(mtype, content):
    """非文本消息的 XML 协议体 → 语义文本（多层嵌套自动展开）；提不出则 [类型] 占位。"""
    c = _deep_unescape(str(content or "")).strip()
    if not c:
        return "[%s]" % (mtype or "消息")
    if not _XML_HINT.search(c):
        return c
    out, pending = [], [c]
    for _ in range(3):
        nxt = []
        for p in pending:
            if _XML_HINT.search(p):
                got = _extract_semantic(p)
                if not got:
                    continue  # 只剩协议噪音，丢弃
                for g in got:
                    g = _deep_unescape(g).strip()  # 嵌套转义 XML：解开后再判断
                    if not g or g in out:
                        continue
                    (nxt if _XML_HINT.search(g) else out).append(g)
            elif p not in out:
                out.append(p)
        pending = [p for p in nxt if p not in out]
        if not pending:
            break
    out = [p for p in out if p.strip()][:3]
    return " ｜ ".join(out) or ("[%s]" % (mtype or "消息"))


class ReaderError(Exception):
    pass


class _DbCorrupt(Exception):
    """数据库镜像损坏类错误：可能是单例缓存了撕裂的合并临时库，重置连接重试或可恢复。"""
    pass


_CORRUPT_HINTS = ("malformed", "not a database", "disk i/o")


def _is_corrupt(e):
    m = str(e).lower()
    return any(h in m for h in _CORRUPT_HINTS)


def _reset_db():
    global _db
    with _lock:
        _db = None
    _nick_cache.clear()
    _disp_cache.clear()
    _self_cache[0] = None   # 换账号/重连后本人昵称必须重取


def _purge_merged_cache():
    """删除 wechatauto 的合并临时库（%TEMP%\\wechatauto_db\\<账号>，保留 keys.json 密钥缓存）。

    上游把「合并结果」按 stamp 跨实例缓存复用；活跃群写入竞态可能产出一个
    quick_check 通过、但 SELECT 才爆 malformed 的坏镜像并被固化——只重建连接
    （_reset_db）不够，必须删掉坏缓存文件强制全量重解密。
    """
    global _db
    with _lock:
        db, _db = _db, None
    if db is None:
        db = _last_db[0]
    _last_db[0] = None
    _nick_cache.clear()
    _disp_cache.clear()
    _self_cache[0] = None
    wd = getattr(db, "workdir", None) if db else None
    if not wd or not os.path.isdir(wd):
        return 0
    removed = 0
    for f in os.listdir(wd):
        if f == "keys.json":
            continue
        try:
            os.remove(os.path.join(wd, f))
            removed += 1
        except OSError:
            pass
    return removed


def _install_nickname_guard(db):
    """上游 _msg_row_to_dict 对索引未命中的 sender_id 会逐条回查 contact.db 取昵称；
    活跃会话期间 contact.db 合并副本偶发 malformed，会让整次读取功亏一篑。
    类级守卫双职责：① 查询失败降级为空串（只影响标签，不影响消息主体读取）；
    ② 按实例缓存成功结果——一次群聊读取能把回查放大成上千次查询。
    失败结果不缓存，避免一次撕裂把某个人的昵称永久固化成空。"""
    cls = type(db)
    if getattr(cls.get_nickname, "_wxguard", False):
        return
    orig = cls.get_nickname

    def safe(self, user, *a, **kw):
        cache = self.__dict__.setdefault("_wxnick_cache", {})
        key = str(user)
        if key in cache:
            return cache[key]
        try:
            got = orig(self, user, *a, **kw)
        except Exception as e:
            print("[wx-schedule] 昵称查询降级(%s)：%s" % (user, e), flush=True)
            return ""
        if got and len(cache) < 4000:
            cache[key] = got
        return got

    safe._wxguard = True
    cls.get_nickname = safe


def _get_db():
    global _db
    with _lock:
        if _db is None:
            if not sys.platform.startswith(("win", "cygwin", "msys")):
                raise ReaderError(
                    "聊天记录读取目前仅支持 Windows 微信（wechatauto-replica）。"
                    "跨平台用法：在 Windows 主力机上做总结，结果经云同步后所有系统可查看；"
                    "其他电脑也可经局域网直接访问主力机服务（http://<主力机IP>:8765/）使用总结功能")
            try:
                from wechatauto import WeChatDB
            except ImportError:
                raise ReaderError("读取聊天记录需安装 wechatauto-replica：pip install wechatauto-replica winsdk pypinyin")
            try:
                _db = WeChatDB()  # 首次会做密钥提取（约 20s），之后走缓存
            except Exception as e:
                raise ReaderError("打开微信本地数据库失败（确认 PC 微信 4.x 已登录）：%s" % e)
            _install_nickname_guard(_db)
        return _db


def _nickname(db, wxid):
    if not wxid:
        return ""
    if wxid in _nick_cache:
        return _nick_cache[wxid]
    name = ""
    try:
        name = db.get_nickname(wxid) or wxid
    except Exception:
        name = wxid
    if len(_nick_cache) < 2000:
        _nick_cache[wxid] = name
    return name


def _display_of(db, user):
    """严格昵称查询：查不到（或 contact.db 异常）返回空串。

    与 _nickname 的区别在于语义：_nickname 找不到时把账号本身当名字回退（显示层
    宁可看到 wxid 也不留空），而发言人判定要回答的是「到底认不认识这个人」，
    两者混用会把账号串当成人名写进 AI 语料。
    """
    u = str(user or "")
    if not u:
        return ""
    if u in _disp_cache:
        return _disp_cache[u]
    name = ""
    try:
        got = str(db.get_nickname(u) or "")
        if got and got != u:
            name = got
    except Exception:
        name = ""
    if name and len(_disp_cache) < 4000:
        _disp_cache[u] = name
    return name


def _self_identity(db):
    """本人 (wxid, 显示名)；取不到时降级 ("", "")，只影响标签不影响读取。"""
    if _self_cache[0] is None:
        wxid = name = ""
        try:
            info = db.get_self_info() or {}
            wxid = str(info.get("username") or "")
            name = str(info.get("remark") or info.get("nick_name") or wxid)
        except Exception as e:
            print("[wx-schedule] 本人昵称获取降级：%s" % e, flush=True)
        _self_cache[0] = (wxid, name)
    return _self_cache[0]


class _Roster(object):
    """会话发言人名册：账号 → 微信界面显示名（备注优先，同微信一致）。"""

    def __init__(self, db, username, disp):
        self.is_room = str(username or "").endswith("@chatroom")
        self.peer = str(username or "")
        self.peer_name = disp or ""
        self.self_wxid, self.self_name = _self_identity(db)
        self.names = {}
        if self.is_room:
            try:
                for m in db.get_group_members(username) or []:
                    u = str(m.get("username") or "")
                    if u:
                        self.names[u] = str(m.get("remark") or m.get("nick_name") or u)
            except Exception as e:
                print("[wx-schedule] 群成员名单读取降级：%s" % e, flush=True)
        elif self.peer:
            self.names[self.peer] = self.peer_name or self.peer
        if self.self_wxid:
            self.names.setdefault(self.self_wxid, self.self_name or self.self_wxid)


def _split_sender(db, roster, raw):
    """拆「发送者账号:\n」前缀 → (wxid, 显示名, 正文, 是否命中)。

    只有前缀账号能对上本会话成员或通讯录时才剥离并据此改名：真人判定
    「note:\n正文」这类巧合，认不出就整段保留，绝不吞掉正文。
    """
    m = _SENDER_PREFIX.match(raw)
    if not m:
        return "", "", raw, False
    token = m.group(1)
    name = roster.names.get(token) or _display_of(db, token)
    if not name:
        return "", "", raw, False
    body = raw[m.end():]
    return token, name, (body if body.strip() else raw), True


def _fallback_sender(roster, row, mtype):
    """没有可用前缀时的发言人判定：系统提示 → 本人 → 名册命中的 sender_username → 对方/群成员。

    宁可显示「群成员」也不写出一个串号串出来的错名字——错名字会直接污染 AI 总结的
    责任人归属，这正是「读取结果和实际内容不符」的主要来源。
    """
    if mtype == "系统消息":
        return "", "系统"
    if str(row.get("sender_id") or "") == _SELF_SENDER_ID:
        return roster.self_wxid, roster.self_name or "我"
    su = str(row.get("sender_username") or "")
    if su and su in roster.names:
        return su, roster.names[su]
    if not roster.is_room:
        return roster.peer, roster.peer_name or roster.peer
    return "", "群成员"


def _refine_type(mtype, raw):
    """引用回复在库里与文件/链接同为 type=49，界面显示是「引用」，按 refermsg 细分。"""
    if mtype == "文件/链接/卡片" and "<refermsg" in raw[:4000].lower():
        return "引用"
    return mtype


def resolve_target(db, target):
    """wxid/群号直接使用；否则按名称搜联系人（唯一匹配才放行）。返回 (username, 显示名)。"""
    t = str(target or "").strip()
    if not t:
        raise ReaderError("请指定会话（wxid 或名称）")
    if t.endswith("@chatroom"):
        # 群名不在 _nick_cache 的常规路径里（contact 撕裂时会退化成裸群号），
        # 优先用群名专用查询，页面标题才与微信列表一致。
        name = ""
        try:
            name = str(db.group_id_to_name(t) or "")
        except Exception:
            name = ""
        return t, name or _nickname(db, t) or t
    if t == "filehelper" or t.startswith("wxid_"):
        return t, _nickname(db, t) or t
    try:
        hits = db.search_contact(t) or []
    except Exception as e:
        raise _DbCorrupt(e) if _is_corrupt(e) else ReaderError("搜索联系人失败：%s" % e)
    # 微信界面显示的是「备注优先」，所以昵称与备注任一精确相等都算命中，
    # 显示名同样备注优先（否则手输备注名会报「匹配到 N 个」或显示成昵称）。
    def _cands(h):
        return [str(h.get("nick_name") or ""), str(h.get("remark") or "")]

    exact = [h for h in hits if t in _cands(h)] or hits
    if len(exact) == 1:
        h = exact[0]
        return str(h.get("username") or ""), (str(h.get("remark") or "") or str(h.get("nick_name") or "") or t)
    if not exact:
        raise ReaderError("未找到名为「%s」的联系人/群（可在列表中点选以使用 wxid）" % t)
    raise ReaderError("「%s」匹配到 %d 个联系人，请改用 wxid 或更精确的备注名" % (t, len(exact)))


def _read_once(target, start_ts, end_ts, scan_limit, max_rows):
    db = _get_db()
    _last_db[0] = db
    username, disp = resolve_target(db, target)
    roster = _Roster(db, username, disp)
    try:
        rows = db.get_messages(username, limit=scan_limit)  # 新→旧
    except Exception as e:
        raise _DbCorrupt(e) if _is_corrupt(e) else ReaderError("读取消息失败：%s" % e)
    out = []
    for r in reversed(rows):
        try:
            ct = int(r.get("create_time") or 0)
        except (TypeError, ValueError):
            continue
        if ct < start_ts or ct > end_ts:
            continue
        raw = r.get("content")
        if isinstance(raw, bytes):
            raw = raw.decode("utf-8", "replace")
        raw = str(raw or "")
        mtype = _refine_type(str(r.get("type") or ""), raw)
        swxid, sname, body, matched = _split_sender(db, roster, raw)
        content = clean_content(mtype, body)
        if not content:
            content = "[%s]" % (mtype or "消息")
        content = content.replace("\u2005", " ")  # @ 提及后的分隔符，界面不可见
        if not matched:
            swxid, sname = _fallback_sender(roster, r, mtype)
        out.append({
            "time": datetime.fromtimestamp(ct).strftime("%Y-%m-%d %H:%M:%S"),
            "sender_wxid": swxid,
            "sender_name": sname,
            "type": mtype,
            "content": content[:2000] + ("…" if len(content) > 2000 else ""),
        })
    dropped = max(0, len(out) - max_rows) if max_rows else 0
    kept = out[-max_rows:] if max_rows else out
    meta = {"hit": len(out), "dropped": dropped, "kept": len(kept),
            "scan_capped": len(rows) >= scan_limit,
            "scan_limit": scan_limit, "max_rows": max_rows}
    return kept, len(rows), disp, meta


def read_messages(target, start_ts, end_ts, scan_limit=20000, max_rows=1500):
    """读取 [start_ts, end_ts]（unix 秒，闭区间）内的消息，时间升序。

    返回 (messages, scanned_count, display_name, meta)。
    messages: [{time, sender_wxid, sender_name, type, content}]——发言人取自信
    content 前缀（见 _SENDER_PREFIX 注释），正文不含微信界面上看不到的账号前缀。
    meta: {hit 窗口内命中, dropped 因上限丢弃, kept 实际返回, scan_capped 扫描是否触顶,
           scan_limit, max_rows}，供页面如实提示「读到的不是全部」。
    非文本消息保留 [图片]/[语音] 等类型占位。

    自愈：微信恰在写入时读到的「malformed」多为上游把撕裂的合并临时库缓存固化，
    依次「重建连接 → 清合并缓存强制全量重解密」重试（共 3 次尝试）；仍失败才报错
    （真损坏需微信端修复）。
    """
    for attempt in (1, 2, 3):
        try:
            return _read_once(target, start_ts, end_ts, scan_limit, max_rows)
        except _DbCorrupt as e:
            if attempt == 1:
                _reset_db()
                print("[wx-schedule] 检测到数据库镜像错误（%s），重置连接重试" % e, flush=True)
                continue
            if attempt == 2:
                n = _purge_merged_cache()
                print("[wx-schedule] 重试仍损坏，已清合并缓存（%d 个文件）强制重建后再试" % n, flush=True)
                time.sleep(1.5)
                continue
            raise ReaderError("数据库镜像持续损坏（%s）：已自动重建连接并清理合并缓存仍失败，"
                              "请完全退出并重启 PC 微信（触发 WAL 检查点）再试；"
                              "若仍失败，用该会话所在微信的「设置→通用→故障修复」修复本地存储" % e)
    return [], 0, "", {}
