# Cond-M&E

Cond-M&E helps project teams plan their work, collect results, and see whether a project is on track. It is built for organizations that manage several projects at once and need one place for plans, numbers, forms, and files.

## What you can do

- **Projects.** Open a project, see who is responsible, and keep its files and lists together.
- **Logframe.** Lay out the goal, outcomes, outputs, and activities, and change the structure as the project changes.
- **Indicators.** Set what you will measure, enter results over time, and follow progress against the target.
- **Activities.** Record what was done and who attended.
- **Forms.** Build a form, collect answers, and share a public link so people outside the team can submit.
- **Reports.** Look at results on the dashboard and export or print a project report.
- **People and access.** Add users and decide what each role is allowed to see and change.

## Getting started

You need Node.js and MySQL.

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

Open the address the frontend prints in the terminal. Edit the copied env files if your database or API address is different.

## Licence

This project is distributed under the **MIT License** — see the [LICENSE](./LICENSE) file.

This licence was added during the project closure so that the platform can be reused and adapted by other organisations, particularly to build comparable monitoring and evaluation tools in other electoral contexts.

## Credits

- **Led by:** Consortium for Networking and Development (COND)
- **Supported by:** AfricTivistes — Election Civic Tech Fund
