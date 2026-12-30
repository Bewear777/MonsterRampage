# 2.3 进化特写版 · 验收记录

基于公开 2.2 提交 `9ac4133d6b096b8b39291760f91e6574698a197d`。原有音乐、打击音效、角色/器官/基因编号、四张地图、三种模式及 `chompevo-v1` 存档键保留。2.2 的详细回归记录见 [历史验收](https://github.com/Bewear777/MonsterRampage/blob/9ac4133d6b096b8b39291760f91e6574698a197d/TESTING.md)。

## 当前版本验证

测试采用 Node 24.24.0、Python 3.12、Playwright 与云端 Chromium，独立浏览器配置，不接触玩家的真实数据。首次并行浏览器任务遇到超时，因此改为单独复测，不把中断的任务报告成通过。

| 测试 | 结果 |
| --- | --- |
| `game.cjs` | 837,950 次有限坐标检查，72 基因、合成、40 场高波次首领测试至100波、读档、无尽转换、20次连战流程通过。 |
| `impact.cjs` | 动作停顿不冻结走位与计时，护盾、格挡、致命受击及99目标特效上限通过。 |
| `expedition.cjs` | 4,608 个刷点、四地图、元素互动、视野追击与热度曲线通过。 |
| `encounters.cjs` | 3,600 个刷点、6种奇遇、3种拾取物、13角色与伙伴、双星连线、镜塔反射、暂停、结束清理通过。 |
| `gear.cjs` | 13角色、39终极形态、27成长阶段、624组挂点（至少1,110变化像素）、15器官、72基因、24移植及合成/读档通过。 |
| `meadow.cjs` | 13角色自动大招距离、冷却、无目标、暂停、手动施放、本能独立、3新角色技能、9路线各3阶段、3伙伴和2种器官联动通过。 |
| `playthrough.cjs` | 固定策略冰铃狐悠闲及标准各通过20波冒险、8场连战、无尽分别35/50波。暂停前开发测试反馈三新角色自动大招悠闲难度各20波、8场、无尽25波，未在接手后重跑该九组。 |
| `auto.py` | 单文件版，667×250触控，13角色、39进化图可达，自动大招默认关闭、保存、暂停切换、同源重载、手动触控和键盘通过。 |
| `evolution.py`（关闭 WebGL） | 单文件版，连战开局、跳过、5/10/15级、矮横屏、减弱动态/静态对比、后台暂停及音频恢复；实际前后画面有像素变化，演出期间位置、生命、冷却、战斗时间均不变，通过。 |
| `evolution.py`（开启 WebGL） | 首场演出观察到 3D 实际绘制，软件渲染较慢后切回兼容图；后续三阶段、跳过、后台、触控和恢复测试通过。不能将其视为真实手机流畅度验证。 |
| `entry.py` 同源升级 | 通过 2.2 实际界面创建三个模式存档，再同源加载 2.3，逐槽核对角色、难度、波次、进化、基因、器官、静音、音量和震屏，通过。 |

## 复现

```sh
python3 tools/offline.py
for t in game impact expedition encounters gear meadow; do node tests/$t.cjs; done
STANDARD=1 node tests/playthrough.cjs
MEADOW=1 node tests/playthrough.cjs
# 安装 Playwright 和 Chromium，或使用 CHROMIUM_PATH 指定浏览器
python3 tests/auto.py MonsterRampage-offline.html
NO_WEBGL=1 python3 tests/evolution.py
python3 tests/evolution.py
python3 tests/entry.py
python3 tests/audio.py MonsterRampage-offline.html
python3 tests/mobile.py MonsterRampage-offline.html
python3 tests/restore.py
```

真实手机操作、系统锁屏及持续帧率仍需实机验证。`entry.py` 的同源升级检测需要本仓库的2.2历史，或设置 `BASE_22` 指向2.2源码目录；测试使用模拟存档，不删除真实玩家记录。
