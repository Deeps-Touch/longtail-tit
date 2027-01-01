# 长尾山雀 · Longtail Tit

河妖 **v2.7.8 双侧耳后** · 59 cm 四槽。两侧回缩 1.05 mm，内收 0.35 mm，沿用 v2.7.7 舌根直角。
[2.7.5 至 2.7.8 差异热图](https://deeps-touch.github.io/longtail-tit/compare/?model=hoyo&a=v31&b=v34&m=heat&max=.5) · [头壳设计台](https://deeps-touch.github.io/longtail-tit/designer/?model=hy&rev=278&view=earB) · [查看双侧](https://deeps-touch.github.io/longtail-tit/inspect/?model=hoyo&variant=v34&quality=high&view=2)


## 河妖后壳与头壳设计台

[头壳设计台 1.3](https://deeps-touch.github.io/longtail-tit/designer/) · [使用图解](https://deeps-touch.github.io/longtail-tit/designer/guide/) · [v2.7.7 舌根近看](https://deeps-touch.github.io/longtail-tit/inspect/?model=hoyo&variant=v33&quality=high&view=2) · [与 v2.7.6 对比](https://deeps-touch.github.io/longtail-tit/designer/change/)

在「装配精修」中选择锁舌，先近看两侧，再按需解锁。主版、少退和多退均提供整壳及局部试件。v2.7.7 保持 v2.7.6 的放平角和耳后让位量，只把舌根两侧与壳口的交接改成直角。请在网站内下载，仓库中的受保护资源需通过站点打开。

[作品库](https://deeps-touch.github.io/longtail-tit/) · [AI 资料索引](https://deeps-touch.github.io/longtail-tit/llms.txt) · [旧版浮光图册](https://deeps-touch.github.io/splat-atlas/#gallery)

## 本机预览

静态网站，无需构建。在项目根目录执行 `python -m http.server 8080 --bind 127.0.0.1`，浏览器打开 `http://127.0.0.1:8080/`。三维预览需要 WebGL 2，另有部分模型和资料从浮光图册按需读取。请通过 HTTP 或 HTTPS 访问，以便浏览器可以正常加载模块、工作线程和三维文件。

## 入口

- [河妖 v2.7.6 试装版](designer/?model=hy&rev=276) 以 59 cm 的 v2.7.5 为基准。锁舌下移并调整角度，A 侧耳后局部回缩。进入装配精修，逐项解锁后调整实体，复核后导出当前试件或整壳 STL。
- [头壳设计台](designer/) 支持灼凉、河妖、河灼和灼河 59 cm 四槽原件。先试「孔阵与刻字示例」或「收窄主筋示例」。导入模型、保存 JSON 和导出 STL 全部在浏览器内处理。每个装配部位默认锁定。提案工具仍仅写入方案，装配精修直接修改几何。未进行打印试配或强度验证。访问保护使用原站登录页和服务工作线程，本地整站需挂载在 /longtail-tit/。

- `#gallery` 汇总灼凉与河妖。五角星指向默认四槽件，使用之前请先验证试条。
- `inspect/?model=zhuoliang&variant=back&quality=low` 打开灼凉。`variant` 支持 `back`、`solid`、`strip`、`scan2`、`scan` 及历史件 `v12`、`v11`、`v10b`。进入 `viewer/?model=zhuoliang&variant=back&tool=fit` 打开打印工作台。`tool=measure` 和 `tool=slice` 直达测量与截面。
- `inspect/?model=hoyo&variant=v23` 打开河妖，可切换 v1.0 至 v2.6。在三维视窗使用 H 切换纯享，Esc 恢复工具栏。
- `#workbench` 选择款式、零件和操作。`print/` 用于河妖的头围、锁座、材料、摆盘、截面和下载。`compare/?model=zhuoliang&a=back&b=v12` 可对比中筋版和首版，`compare/?model=hoyo` 对比河妖。部分组合只有并排及滑动对比。
- `#capture` 包含取景、曝光和转速换算。`docs/angles.html` 按组逐帧回放实测盘面，并提供各组 CSV。第 240 组保留在档案用于检查卡顿。候选机位数量不代表高斯实际训练张数。
- `#docs` 提供报告及阶段资料。`#ai` 可复制公开索引、填写委托并下载提示词。`llms.txt` 中的文档地址指向正式站点。
- `#photos` 提供实物照片与本机试装相册。导入的照片及备注存入当前浏览器 IndexedDB，可导出 ZIP。此站没有公共投稿数据库，导入不会把照片传给其他人。浏览器数据清理前请先导出保存。

## 文件关系

`catalog.json` 保留河妖 17 个版本的元数据与原始下载地址。`media/` 中的流畅预览为独立的小文件，仅供观察。河妖高清预览、原始附件、打印网格和对比热图依赖原站公开资源，分别从 `deeps-touch.github.io/splat-atlas/` 与原仓库 Releases 读取。打印数据和热图在支持 Web Crypto 的浏览器上核验 SHA-256，下载原件和打印导出不会使用流畅预览网格。

`docs/` 包含本次报告、相机参数与转角统计。`records/hoyo-backshell/` 是河妖资料及各版本重现提示词。`ai/` 保存新项目模板和检查清单。`viewer/` 包含灼凉模型与工作台。`vendor/` 保留 Three.js、Spark 和 Lucide 的运行依赖与许可文件。

## 中筋版与历史文件

默认灼凉四槽、无槽和装配带分别使用 viewer/files 下的 rib、plain 和 band。早期的 back、solid、strip 保留不动。普通区域在基准头围下约 3 mm。只有塑料筒耳及孔，参考螺杆不进显示或制造文件。详见 docs/rib.html。实拍高斯原版及优化版仍可在 gscompare/ 查看。

手机顶层导航由 mobile-nav.js 提供。查看器左上角展开站点，右上角选择补光或工具。手持机位可通过分享按钮复制。

## 使用边界

高斯呈现外观，打印件请使用经过核对的制造模型。网页截面用于检查，实际打印请根据机器、材料和固化条件在对应切片软件生成机台文件。调整头围后要复核五金与装配间隙。

