# -*- coding: utf-8 -*-
"""wx_reader 消息读取自测（无第三方依赖）：协议体清洗 + 发言人归属 + 读取元信息。

运行：python tests/test_wx_reader_clean.py
发言人规则（真机结论）：群聊 content 带「发送者账号:\n」前缀且前缀才是真人，
上游 sender_username（SenderName2Id rowid）跨分片串号不可信。
"""

import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "wechat_scheduler"))

import wx_reader  # noqa: E402
from wx_reader import clean_content  # noqa: E402


def check(name, got, want):
    if got != want:
        raise AssertionError("%s: got %r, want %r" % (name, got, want))


def test_plain():
    check("普通文本原样", clean_content("文本", "今天进度如何？"), "今天进度如何？")
    check("空内容给占位", clean_content("图片", ""), "[图片]")
    check("非XML短串原样", clean_content("文本", "ok"), "ok")


def test_quote():
    # 引用消息：外层 content 是真实消息，refermsg 内层是被引用原文
    xml = ('<?xml version="1.0"?><msg><img aeskey="x"/><refermsg>'
           '<type>57</type><content>我不知道变更位置是哪里</content><displayname>SIE Jamison</displayname>'
           '</refermsg><title></title><content>@未来(☆_☆) - 新PCBA 的制程不影响吗？包含焊接跟分析？</content></msg>')
    out = clean_content("引用", xml)
    # refermsg 内层原文在前、外层新消息在后，两段都保留（对 AI 理解上下文有用）
    check("引用取双段 content", out, "我不知道变更位置是哪里 ｜ @未来(☆_☆) - 新PCBA 的制程不影响吗？包含焊接跟分析？")


def test_card_title():
    xml = '<appmsg appid="" sdkver="0"><title>CTJ1129837875: 我来看看</title><des></des><type>57</type></appmsg>'
    check("卡片取 title", clean_content("文件/链接/卡片", xml), "CTJ1129837875: 我来看看")


def test_nested_escaped():
    # 真机案例：content 内嵌「转义后的 XML」——unescape 后迭代提取，绝不输出原始标签
    inner = "&lt;?xml version=&quot;1.0&quot;?&gt;&lt;msg&gt;&lt;img aeskey=&quot;k&quot;/&gt;&lt;yunpan_ext folder=&quot;3&quot; /&gt;&lt;/msg&gt;"
    xml = "<msg><appmsg><title>1号线</title><content>%s</content></appmsg></msg>" % inner
    out = clean_content("文件/链接/卡片", xml)
    check("嵌套转义只剩语义文本", out, "1号线")  # 内层是纯协议噪音（img/yunpan），丢弃
    assert "<" not in out and "xml" not in out.lower(), "不应残留 XML"
    # 双重转义（真机实测存在 &amp;lt; 形态）
    xml2 = "<msg><appmsg><title>2号线</title><content>&amp;lt;?xml version=&amp;quot;1.0&amp;quot;?&amp;gt;&amp;lt;msg&amp;gt;&amp;lt;img/&amp;gt;&amp;lt;/msg&amp;gt;</content></appmsg></msg>"
    check("双重转义同样清洗", clean_content("文件/链接/卡片", xml2), "2号线")


def test_pure_noise():
    xml = '<msgsource><signature>N0_V1_9BRn+xb</signature><tmp_node/></msgsource>'
    check("纯噪音给类型占位", clean_content("系统消息", xml), "[系统消息]")


# ------------------------------------------------------------- 发言人归属
T1, T2, T3, T4, T5, T6 = 1000, 2000, 3000, 4000, 5000, 6000
ROOM = "25097795564@chatroom"
PEER = "wxid_peer"

ROOM_ROWS = [  # 新→旧（与 wechatauto.get_messages 一致）
    {"create_time": T6, "type": "文本", "sender_id": 17, "sender_username": "wxid_wrong1",
     "content": "qiujx919:\n盐雾测试48hr就掉砂了？"},
    {"create_time": T5, "type": "文本", "sender_id": 2, "sender_username": "",
     "content": "我发给你"},
    {"create_time": T4, "type": "系统消息", "sender_id": 8, "sender_username": "wxid_sys",
     "content": '<sysmsg type="revokemsg"><revokemsg><content>"Sunny" 撤回了一条消息</content></revokemsg></sysmsg>'},
    {"create_time": T3, "type": "文本", "sender_id": 99, "sender_username": "wxid_ghost",
     "content": "notewoxy:\n这段前缀认不出，必须原样保留"},
    {"create_time": T2, "type": "图片", "sender_id": 17, "sender_username": "qiujx919",
     "content": '<msg><img aeskey="k" length="123"/></msg>'},
    {"create_time": T1, "type": "文件/链接/卡片", "sender_id": 27, "sender_username": "wxid_wrong2",
     "content": 'wxid_sunny:\n<?xml version="1.0"?><msg><appmsg><refermsg><content> ageing 数据谁跑</content>'
                '<displayname>SIE - Kevin</displayname></refermsg><title>回复内容</title></appmsg></msg>'},
]

PEER_ROWS = [
    {"create_time": T2, "type": "文本", "sender_id": 2, "sender_username": "", "content": "ok"},
    {"create_time": T1, "type": "文本", "sender_id": 3, "sender_username": "wxid_ghost",
     "content": "可以請工廠用 Savvy CAN 去看"},
]


class FakeDB(object):
    """真机形态：群消息带账号前缀、sender_username 串到别人身上、本人 sid==2。"""

    NICK = {PEER: "Jonathan Chen", "wxid_me": "simon.yuan", "wxid_ghost": "路人甲"}
    MEMBERS = [
        {"username": "qiujx919", "nick_name": "邱建勋(Kevin)", "remark": "Lyft SIE - Kevin Qiu"},
        {"username": "wxid_sunny", "nick_name": "Sunny", "remark": "Lyft GSM - Sunny"},
    ]

    def __init__(self, rows):
        self.rows = rows
        self.nick_calls = 0

    def get_nickname(self, user):
        self.nick_calls += 1
        return self.NICK.get(user, user)

    def get_self_info(self):
        return {"username": "wxid_me", "nick_name": "simon.yuan", "remark": ""}

    def get_group_members(self, room):
        return self.MEMBERS

    def group_id_to_name(self, room):
        return ROOM

    def get_messages(self, user, limit=3000):
        return list(self.rows[:limit])


def _read(rows, target, **kw):
    """跑一次读取并还原缓存（真人判定依赖名册/本人缓存，测试间不得串味）。"""
    wx_reader._reset_db()
    orig = wx_reader._get_db
    wx_reader._get_db = lambda: FakeDB(rows)
    try:
        return wx_reader.read_messages(target, 0, 99999999999, **kw)
    finally:
        wx_reader._get_db = orig
        wx_reader._reset_db()


def test_sender_attribution():
    msgs, scanned, disp, meta = _read(ROOM_ROWS, ROOM)
    check("会话显示名取群名", disp, ROOM)
    check("扫描数", scanned, len(ROOM_ROWS))
    check("窗口内全部返回", len(msgs), 6)
    kv = {m["content"]: m for m in msgs}

    kevin = kv["盐雾测试48hr就掉砂了？"]
    check("群聊按 content 前缀定发言人", kevin["sender_name"], "Lyft SIE - Kevin Qiu")
    check("前缀剥离后正文与微信界面一致", kevin["sender_wxid"], "qiujx919")

    me = kv["我发给你"]
    check("本人消息不再顶会话名", me["sender_name"], "simon.yuan")
    check("本人 wxid", me["sender_wxid"], "wxid_me")

    sysm = kv['"Sunny" 撤回了一条消息']
    check("系统消息标为系统", sysm["sender_name"], "系统")

    ghost = kv["notewoxy:\n这段前缀认不出，必须原样保留"]
    check("认不出的前缀不吞正文", ghost["content"], "notewoxy:\n这段前缀认不出，必须原样保留")
    check("认不出的发送人给中性标签", ghost["sender_name"], "群成员")
    assert "路人甲" not in ghost["sender_name"], "不得用串号 sender_username 编名字"

    img = kv["[图片]"]
    check("无前缀但 sid 命中名册", img["sender_name"], "Lyft SIE - Kevin Qiu")

    quote = [m for m in msgs if m["type"] == "引用"]
    check("refermsg 细分为引用", len(quote), 1)
    check("引用消息发言人取前缀", quote[0]["sender_name"], "Lyft GSM - Sunny")
    assert quote[0]["content"].startswith("回复内容"), quote[0]["content"]
    assert "wxid_sunny" not in quote[0]["content"], "XML 卡片同样要剥前缀"

    # @ 提及后的 U+2005 分隔符微信不显示，读取应归一为空格
    at = _read([{"create_time": T1, "type": "文本", "sender_id": 17,
                 "sender_username": "", "content": "qiujx919:\n@simon.yuan\u2005看下这个"}], ROOM)[0]
    check("U+2005 归一为空格", at[0]["content"], "@simon.yuan 看下这个")


def test_one_to_one_attribution():
    msgs, _, disp, meta = _read(PEER_ROWS, PEER)
    check("1对1 会话显示名", disp, "Jonathan Chen")
    kv = {m["content"]: m for m in msgs}
    check("本人（sid=2）标为自己", kv["ok"]["sender_name"], "simon.yuan")
    check("对方消息统一归会话对象", kv["可以請工廠用 Savvy CAN 去看"]["sender_name"], "Jonathan Chen")
    assert kv["可以請工廠用 Savvy CAN 去看"]["sender_name"] != "路人甲", "1对1 不得信 sender_username"


def test_read_meta():
    msgs, scanned, disp, meta = _read(ROOM_ROWS, ROOM, scan_limit=3, max_rows=2)
    check("上限截断后只留最近", len(msgs), 2)
    check("meta.hit 为窗口内命中", meta["hit"], 3)
    check("meta.dropped 如实上报", meta["dropped"], 1)
    check("meta.kept", meta["kept"], 2)
    check("扫描触顶标记", meta["scan_capped"], True)
    check("截断保最新而非最旧", msgs[-1]["content"], "盐雾测试48hr就掉砂了？")
    _, _, _, meta2 = _read(ROOM_ROWS, ROOM, scan_limit=99, max_rows=99)
    check("未触顶不报警", meta2["scan_capped"] or meta2["dropped"], 0)


def test_corrupt_selfheal():
    """镜像损坏错误 → 第 2 次尝试前重置连接；第 3 次尝试前清合并缓存；普通错误不重试。"""
    import tempfile

    calls = {'n': 0}
    wd = tempfile.mkdtemp(prefix="wxcache-")
    open(wd + "/message__message_0.db", "w").write("bad")
    open(wd + "/message__message_0.db.stamp", "w").write("x")
    open(wd + "/keys.json", "w").write("{}")

    class FakeDB:
        workdir = wd

        def get_nickname(self, w):
            return w

        def get_messages(self, user, limit=3000):
            calls['n'] += 1
            if calls['n'] <= 2:  # 前两次都损坏：走「重置连接」+「清缓存」两级自愈
                raise Exception('database disk image is malformed')
            return []

    orig = wx_reader._get_db
    wx_reader._get_db = lambda: FakeDB()
    try:
        msgs, scanned, disp, meta = wx_reader.read_messages('filehelper', 0, 99999999999)
        check("两级自愈后成功", calls['n'], 3)
        check("坏缓存已删（db 文件）", os.path.exists(wd + "/message__message_0.db"), False)
        check("坏缓存已删（stamp）", os.path.exists(wd + "/message__message_0.db.stamp"), False)
        check("密钥缓存保留", os.path.exists(wd + "/keys.json"), True)
        check("自愈后仍返回 meta", meta.get("hit"), 0)

        calls['n'] = 0

        class BadDB(FakeDB):
            def get_messages(self, user, limit=3000):
                calls['n'] += 1
                raise Exception('no such table: message_0')

        wx_reader._get_db = lambda: BadDB()
        try:
            wx_reader.read_messages('filehelper', 0, 99999999999)
            raise AssertionError('应抛出 ReaderError')
        except wx_reader.ReaderError as e:
            check("非损坏错误不重试", calls['n'], 1)
            assert '读取消息失败' in str(e)
    finally:
        wx_reader._get_db = orig


def test_nickname_guard():
    """get_nickname 抛错（contact.db 撕裂副本）→ 降级空串，不炸整次读取。"""

    class G:
        def get_nickname(self, user):
            raise Exception("database disk image is malformed")

    wx_reader._install_nickname_guard(G())
    check("昵称查询失败降级为空", G().get_nickname("wxid_x"), "")
    # 幂等：重复安装不叠加包装
    wx_reader._install_nickname_guard(G())
    check("守卫幂等", G().get_nickname("wxid_y"), "")


def test_nickname_memo():
    """成功结果按实例缓存（一次读取不再逐条回查），失败结果不缓存（不固化撕裂）。"""

    class C:
        def __init__(self):
            self.n = 0

        def get_nickname(self, user):
            self.n += 1
            if user == "bad":
                raise Exception("database disk image is malformed")
            return "N-" + user

    db = C()
    wx_reader._install_nickname_guard(db)
    check("首次查询", db.get_nickname("wxid_a"), "N-wxid_a")
    check("命中缓存不再查库", db.get_nickname("wxid_a"), "N-wxid_a")
    check("成功只查一次", db.n, 1)
    check("失败降级", db.get_nickname("bad"), "")
    check("失败不缓存故会重试", db.get_nickname("bad"), "")


def test_truncate_long_content():
    long = _read([{"create_time": T1, "type": "文本", "sender_id": 17,
                   "sender_username": "", "content": "qiujx919:\n" + "字" * 2100}], ROOM)[0]
    check("超长正文截到 2001", len(long[0]["content"]), 2001)
    assert long[0]["content"].endswith("…"), "截断要留可见标记"


if __name__ == "__main__":
    for fn in [test_plain, test_quote, test_card_title, test_nested_escaped, test_pure_noise,
               test_sender_attribution, test_one_to_one_attribution, test_read_meta,
               test_corrupt_selfheal, test_nickname_guard, test_nickname_memo,
               test_truncate_long_content]:
        fn()
        print("PASS %s" % fn.__name__)
    print("ALL PASS")
