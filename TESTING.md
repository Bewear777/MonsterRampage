# 2.4 兽潮难度版 · 验收记录

基于公开 2.3 `d2cba76f2828c80e5b20ca9338e7d3f8324642dc`。只修改难度策略、密集兼容渲染、版本缓存和相应测试。原 13 角色、39 条路线、自动大招、特写、音效和 `chompevo-v1` 存档不变。[2.3 历史验收](https://github.com/Bewear777/MonsterRampage/blob/d2cba76f2828c80e5b20ca9338e7d3f8324642dc/TESTING.md)。

## 同种子兽潮对照

`tests/difficulty.cjs` 三个固定种子、每波前10秒移动，关闭武器并临时免伤以单独测量刷怪，不代表实际击杀速度。统计距玩家355单位内的普通敌人平均数量：

| 波次 | 悠闲 2.3 → 2.4 | 标准 2.3 → 2.4 | 噩梦 2.3 → 2.4 |
| --- | ---: | ---: | ---: |
| 1 | 9.95 → 9.95 | 10.38 → 19.14 | 10.73 → 23.51 |
| 8 | 16.11 → 16.11 | 17.72 → 34.56 | 18.63 → 55.40 |
| 16 | 26.99 → 26.99 | 30.24 → 58.57 | 31.93 → 73.47 |

活跃敌人上限仍为99；普通怪生命、速度、受击伤害增加，标准与噩梦逐步降低治疗/护盾和受击无敌，击杀经验及金币相应校准。前2/3波适当爬坡。真实噩梦第一波使用冰铃狐、同种子：站桩失败，主动寻找安全走位/闪避通过；没有修改伤害、生命、时间或胜负条件。

## 验证结果

- `difficulty.cjs`：密度、难度梯度、恢复、护盾上限、无敌、99敌人上限通过；对照基线悠闲不变。
- `game.cjs`、`impact.cjs`、`expedition.cjs`、`encounters.cjs`、`meadow.cjs`：核心机制回归，含39路线、13自动大招、事件与装备等。挑战旗过期测试隔离成长选择，确保模拟时间完整推进。
- `STANDARD=1 node tests/playthrough.cjs`：固定冰铃狐走位与构筑规则，悠闲20波、8战、无尽35波；标准20波、8战、无尽50波全部通过。不是所有角色或难度的通关率。
- `swarm.py`：Chromium 390×844 竖屏模拟，兼容渲染，构造99普通怪，验证画面、声音、触控暂停、缓存的10张小怪朝向贴图；短样本约48 FPS。真实手机持续帧率/温升仍需实机验证。密集时仅降低普通怪绘制复杂度及普通浮字数量，保留玩家、首领、精英、危险红圈和实际碰撞。

## 复现

```sh
python3 tools/offline.py
node tests/difficulty.cjs /path/to/2.3
for t in game impact expedition encounters meadow; do node tests/$t.cjs; done
STANDARD=1 node tests/playthrough.cjs
CHROMIUM_PATH=/path/to/chromium python3 tests/swarm.py
```

## 2.4.1 灵兽乐园回归

- `node tests/paradise.cjs`：全部13个角色均可在手动专属技产生两个8秒、2倍攻击分身；满22个普通召唤物仍保证两个位置，反复触发不会增加总数超过24或移除正常伙伴；真实发射弹丸并按时消失；自动施放有效，暴走和被封印不触发。
- `CHROMIUM_PATH=/path/to/chromium python3 tests/paradise.py`：390×844 竖屏兼容横置入口，真实触摸专属技能按钮后，60敌人场景实际绘制3张玩家模型与两个「灵兽 8s」标签；未见页面错误。已查看截图。实机待测。
- `game.cjs`、`meadow.cjs`、`difficulty.cjs` 均通过，未修改兽潮难度策略与旧存档。
