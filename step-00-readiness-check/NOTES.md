\# Step 00: Readiness Check — Notes



\*\*Date:\*\* 29 November 2026  

\*\*Repository:\*\* `MWaqarAhmedGH/learn-mcp`  

\*\*Branch:\*\* `main`



\## Tool Versions



| Tool | Verified version |

|---|---|

| Node.js | v26.5.0 |

| npm | 11.17.0 |

| Git | 2.55.0.windows.3 |

| Wrangler | 4.169.1 |

| Python | 3.14.6 |

| PostgreSQL client (psql) | 17.11 |

| Docker | 29.9.3 |

| GitHub CLI (gh) | 2.96.0 |

| Docker Compose | 5.7.1 (previously verified) |



\## Readiness Checks



| Check | Passed? | What I read |

|---|---|---|

| 1. Git and GitHub | Partially — local setup verified | Cloned my fork, checked the repository, branch, remotes and GitHub authentication. Final GitHub Desktop commit, tag and push test is pending. |

| 2. Terminal | Yes | Set and read a PowerShell environment variable using `$env:STOCKROOM\_ENV`. Confirmed it was not saved as a User or Machine environment variable. |

| 3. Reading TypeScript | Yes | Reviewed the `checkStock` example. Understood Zod validation, positive whole-number checks, `async`/`await`, HTTP responses and error handling. |

| 4. HTTP, JSON and APIs | Yes | Used `curl.exe` to inspect the GitHub repository API response. Identified `200 OK`, JSON content type, the `main` default branch and the expected `404 Not Found` response for a missing repository. |

| 5. SQL basics | Yes | Reviewed a `JOIN`, `WHERE`, `GROUP BY` and `SUM` query. Understood why only Karachi Foods appears with a total of 500, and how a foreign key relates to a primary key. |

| 6. Keeping secrets safe | Yes | Verified that `.dev.vars` is ignored by Git. Understand that local secrets belong in `.dev.vars`, production secrets can be configured with `wrangler secret put`, and exposed keys must be revoked or rotated immediately. |

| 7. Working with Claude in a Claude project | Partially — adapted for the free workflow | Reviewed the intended Claude project and skills workflow. Claude Code CLI is installed, but subscription authentication is unavailable with my current free account. I will use the available Claude Free experience for guidance and code review, run commands locally, inspect changes myself, and commit or push through GitHub Desktop. |



\## Git and Secrets Notes



\- My fork is `https://github.com/MWaqarAhmedGH/learn-mcp`.

\- The local repository is on the `main` branch.

\- GitHub CLI authentication was verified.

\- `.dev.vars` is listed in `.gitignore`; real secrets must never be committed.

\- I will review every change before committing or pushing.

\- I will not share API keys, passwords or access tokens.



\## Current Readiness



The development tools are installed and verified. The core terminal, TypeScript, HTTP/API, SQL and secrets-safety checks have been completed. The GitHub Desktop commit/tag/push test remains, and the Claude workflow will use the free-account-compatible approach described above.



\*\*Next:\*\* Complete the GitHub Desktop review, commit, tag and push for Step 00 before moving to Step 01.

