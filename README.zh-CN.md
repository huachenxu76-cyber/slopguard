<div align="center">

# 🧹 SlopGuard（中文文档）

**零大模型、零运行时依赖的“AI 垃圾代码 (AI Slop)”静态检测器与 PR 质量守门员**

[![CI](https://github.com/huachenxu76-cyber/slopguard/actions/workflows/ci.yml/badge.svg)](https://github.com/huachenxu76-cyber/slopguard/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/运行时依赖-0-brightgreen.svg)](./package.json)

[English](./README.md) · [简体中文](./README.zh-CN.md)

</div>

---

## 为什么大家急需 SlopGuard？

现在团队和开源社区每天都在接收大量由 AI 辅助生成的代码，维护者最头疼的不是语法错误，而是典型的 **“AI 味垃圾代码 (AI Slop)”**：
- 偷懒省略占位符（`// ... rest of code remains the same`）直接被提交进仓库
- 空 `catch (err) {}` 或 Python `except: pass` 静默吞掉线上致命异常
- 忘记删掉的聊天话术（`// Certainly! Here is the updated...`）
- 生产代码里残留 `sk-xxxx` 假密钥和 `https://api.example.com` 幻觉接口
- 为了让编译通过满屏乱加 `: any`、`as any` 和无说明的 `@ts-ignore`
- 毫无信息量的废话注释（`// Step 1: Import necessary modules`）以及千篇一律的紫粉渐变 Tailwind UI

**SlopGuard** **不调用任何大模型**（0 Token 成本、100% 确定性、毫秒级静态扫描），支持 **`--diff` 增量扫描模式**，老项目也能零负担在 PR 阶段精准拦截新增 AI 垃圾代码！

---

## ⚡ 快速上手

```bash
git clone https://github.com/huachenxu76-cyber/slopguard.git
cd slopguard && npm install && npm run build

# 1. 一键体验内置 AI 垃圾代码 PR 拦截演示
npm run demo

# 2. 只扫描当前 Git 修改过的新增行（非常适合提交前自检）
node dist/src/cli.js /path/to/repo --diff

# 3. 扫描整个目录并输出代码清爽度评分 (Hygiene Score 0-100)
node dist/src/cli.js /path/to/repo --fail-on medium
```

---

## 📏 10 大内置检测规则

- **`SLOP001` (HIGH)**：AI 偷懒截断注释（如 `// ... rest of code remains the same`）
- **`SLOP002` (HIGH)**：空 `catch` / `except: pass` 静默吞异常
- **`SLOP003` (HIGH)**：源码中残留大模型对话语气（`Certainly!`、`As an AI` 等）
- **`SLOP004` (MEDIUM)**：非测试文件中硬编码 `sk-xxxx` 占位密钥或 `api.example.com` 假域名
- **`SLOP005` (MEDIUM)**：滥用 `any` 类型逃逸或无理由 `@ts-ignore`
- **`SLOP006` (MEDIUM)**：未实现运行时陷阱（`throw new Error("Not implemented")` / `NotImplementedError`）
- **`SLOP007` (LOW)**：冗余布尔返回（`if (x) return true; else return false;`）
- **`SLOP008` (LOW)**：逐行复读机废话注释（`// Step 1: Initialize variables`）
- **`SLOP009` (LOW)**：遗留的 `console.log("DEBUG...")` 调试打印
- **`SLOP010` (LOW)**：经典 AI 紫粉渐变模板风 UI（`from-purple-500 to-pink-500`，可用 `--no-ui` 关闭）

---

## 开源协议

[MIT](./LICENSE) © [huachenxu76-cyber](https://github.com/huachenxu76-cyber)
