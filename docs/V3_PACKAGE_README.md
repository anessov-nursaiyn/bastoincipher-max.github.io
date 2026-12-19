# BASTION CIPHER V3.0 — installation / first run

This is an AI development instruction system, not a runnable trading application. Extract archive. In an existing project, back up and compare root `CLAUDE.md` and `docs/` before merging; do not overwrite existing instructions/code. Copy package contents to repo root (or a new project folder). Keep `reference/` for audit, not always-loaded context. Launch Claude Code from the project root if installed. First prompt:

> Прочитай CLAUDE.md, docs/PROJECT_STATE.md, docs/PRODUCT_SPEC.md и docs/ROADMAP.md. Выполни S00: проверь существующий репозиторий, окружение и тесты, зафиксируй фактическое состояние, риски и один следующий вертикальный срез. Не переписывай рабочую архитектуру и не подключай платные API. Если среда позволяет, начни первый безопасный срез и выполни его тесты.

Reference check: `python3 qa/reference_checks.py` (no packages needed). Application commands depend on actual repo, determined in S00. Files in `qa/` are reference fixtures, not production code. Read only relevant docs during each task. No secrets needed for local MVP; configure data providers only after verifying entitlements and owner budget. No trade execution.

Root CLAUDE.md governs process, PRODUCT_SPEC covers all features, ARCHITECTURE and DATA_CONTRACTS engineering, FINANCIAL_ENGINE and TRADING_METHODOLOGY calculations, SECURITY and DESIGN_SYSTEM safeguards/UI, ACCEPTANCE_TESTS tests, ROADMAP order, PROJECT_STATE/DECISIONS/CHANGELOG continuity. Reference V2 source retained verbatim. See qa/REFERENCE_REPORT.md for actual reference execution. All application tests and live connections remain unverified.
