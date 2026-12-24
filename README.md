# Life Savers

<p>
  <a href="https://hemanth632.github.io/life-savers/"><img src="./docs/demo-badge.svg" width="224" alt="Try the Life Savers interactive demo"></a>
</p>

<picture>
  <source media="(max-width: 600px)" srcset="./docs/showcase-preview-mobile.svg">
  <img src="./docs/showcase-preview.svg" width="100%" alt="Life Savers illustrated workspace overview.">
</picture>

A local blood-donation coordination workspace built from the Life Savers software engineering brief. It brings donor registration, recipient references, hospital requests, donation-center discovery and visit history together in a responsive interface.

## Run locally

Install Python 3.10 or newer, then run from this directory.

```sh
python app.py
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000). No additional packages or build steps are required. To choose a different port or database file, use `python app.py --port 8080 --database demo.sqlite3`.

The first run creates a SQLite database with fictional sample records. Stop the server and remove the local database file to restore the original sample data on the next start.

## Interactive demo

The [browser demo](https://hemanth632.github.io/life-savers/) runs without installation. Explore the directory, create sample requests and visits, and review donation history. Changes stay in browser storage. Use **Reset sample data** in the sidebar to start again. The demo does not send records to a server.

To rebuild the published static files after changing the application, run `python scripts/build_demo.py`. The browser adapter lives in `demo/adapter.js`. GitHub Pages serves the `docs/` directory.

## Features

- **Overview** shows current workspace totals, recent requests and upcoming visits.
- **Donor directory** supports registration, city and group filtering, booking and completed donation history.
- **Recipient records** use fictional case references that can be linked to hospital requests.
- **Blood requests** track requested groups, units and open, fulfilled or closed status.
- **Appointments** support scheduling, cancellation and recording completed visits.
- **Donation centers** can be searched by name or city and selected for a demo visit.
- **Learn & eligibility** explains the process and offers a short learning quiz with a link to WHO information.

## Scope and limitations

This is a local educational prototype. All seeded people, hospitals, centers, addresses and requests are fictional. Do not enter real patient or sensitive health information. The app has no user accounts, access controls, live center integration, appointment confirmation or clinical validation. The quiz checks understanding only. A qualified blood service must determine donor eligibility, verify blood products and confirm appointments. Group labels do not establish compatibility. The local server is intended for demonstration on your own computer.

## Tests

```sh
python -m unittest discover -s tests -v
node --test demo/adapter.test.cjs
```

The tests exercise seed repeatability, registration, booking, duplicate prevention, request status changes, input validation and the HTTP form flow. See [project documentation](docs/project-plan.md) for scope, planning, architecture, diagrams and manual test cases.

## Project structure

```text
app.py                 Python HTTP application and SQLite persistence
static/index.html      Application shell
static/styles.css      Responsive visual design
static/app.js          Navigation, forms and workspace views
tests/test_app.py      Automated functional tests
docs/project-plan.md   Planning, diagrams and test reporting
```
