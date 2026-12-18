# Keeping the three assignment stages in GitHub

The brief asks for the three stages to stay visible through folders, branches or tagged commits. This project uses **folders for code and tags for history**, all in your existing repository `Ridanawaz2701/GreenLoop` (which currently holds Assignment 1 at its root, 4 commits on `main`, latest commit `2c9268a`, 0 tags):

```
GreenLoop/
├── assignment-1-static/     Assignment 1 (moved from the repo root)
├── assignment-2-php/        Assignment 2 (copied from your GreenLoop-PHP repo)
├── client/  server/  docs/  screenshots/  README.md   Assignment 3 (MERN)
└── index.html               redirect so the Assignment 1 Pages link keeps working
```

## Steps (copy and paste)

```bash
git clone https://github.com/Ridanawaz2701/GreenLoop.git
cd GreenLoop
git log --oneline            # the Assignment 1 commits, newest first

# 1. Tag Assignment 1 exactly as it was submitted (HEAD = 2c9268a in your screenshot)
git tag -a assignment-1 -m "Assignment 1: static client-side application"
git push origin assignment-1
```

**2. Move Assignment 1 into its folder** (history is preserved by `git mv`). Note that its README is currently called `README .md` with a space, which GitHub does not display as a README; the rename below fixes that.

```bash
mkdir assignment-1-static
git mv app.js index.html styles.css DESIGN_NOTE.md screenshots assignment-1-static/
git mv "README .md" assignment-1-static/README.md
git commit -m "Move Assignment 1 into assignment-1-static/"
```

**3. Add Assignment 2** from the unzipped `GreenLoop-MERN` folder you downloaded (it contains `assignment-2-php/`; your original Assignment 2 repository `GreenLoop-PHP` stays untouched). Replace `<path>` with where you unzipped it:

```bash
cp -r <path>/GreenLoop/assignment-2-php .
git add assignment-2-php
git commit -m "Add Assignment 2 (PHP + SQLite + Fetch API)"
git tag -a assignment-2 -m "Assignment 2: PHP + SQLite + Fetch API"
```

**4. Add Assignment 3** in a branch, with a few meaningful commits:

```bash
git checkout -b assignment-3-mern
cp -r <path>/GreenLoop/{server,client,docs,screenshots,package.json,Dockerfile,docker-compose.yml,render.yaml,.gitignore,.dockerignore,index.html,README.md} .
# (screenshots/ and index.html already exist or are replaced: that is fine)

git add server/package.json server/package-lock.json server/src/config.js server/src/db.js server/src/errors.js server/src/models
git commit -m "A3: Express app skeleton, config from env, Mongoose models"
git add server/src/validators server/src/services server/src/middleware server/src/routes server/src/docs server/src/app.js server/src/server.js
git commit -m "A3: REST API with auth, roles, ownership and status workflow"
git add server/src/seed server/scripts server/.env.example
git commit -m "A3: seed/demo data and DB inspection script"
git add server/tests
git commit -m "A3: API tests (normal, validation, unauthorized, concurrency)"
git add client
git commit -m "A3: React client (slots, request form, my requests, coordinator pages)"
git add -A
git commit -m "A3: docs, README with screenshots, deployment files"

git tag -a assignment-3 -m "Assignment 3: full-stack MERN"
git checkout main
git merge assignment-3-mern
git push origin main assignment-3-mern --tags
```

## Keeping the Assignment 1 live link working

Your submitted link `https://ridanawaz2701.github.io/GreenLoop/` is served from the repo root. After step 2 there is no `index.html` for the app at the root, so the root `index.html` included in this project is a one-line **redirect** to `assignment-1-static/`. Keep it in the repository root. The Assignment 1 app then lives at `https://ridanawaz2701.github.io/GreenLoop/assignment-1-static/` (all its files use relative paths, so nothing else changes).

## Before you push

* `git status` must **not** list `server/.env` or any `node_modules/` (the `.gitignore` covers both). Copy `server/.env.example` to `server/.env` on your own machine only.
* `git log --oneline --decorate` should show the tags `assignment-1`, `assignment-2` and `assignment-3`. Add a screenshot of that output to the README (see the note under *GitHub evidence*).
* Put your deployed Assignment 3 URL in the table at the top of `README.md`.
