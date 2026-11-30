# Files and GitHub Lab

An interactive practice site for the 3-day "Files, Folders, and GitHub" assignment.
Students practice file paths, local versus cloud files, and the GitHub Desktop cycle
(create, commit, publish, push, pull, revert, and conflicts) in safe practice copies.
It teaches GitHub Desktop only, with no command line. Nothing on the site touches
students' real files, and nothing is sent anywhere.

There is no build step and no outside service. Every file here is served as is by
GitHub Pages, so it works on school networks that block other sites.

## Publish it

1. Create a new public repository on GitHub.
2. Upload every file in this folder to the root of the repository, on the `main` branch.
3. Open Settings > Pages. Under "Build and deployment", choose "Deploy from a branch",
   select `main` and `/ (root)`, and save.
4. After a minute the site is live at
   `https://YOUR-NAME-OR-ORG.github.io/REPOSITORY-NAME/`.

## What is on the site (three days, about 90 minutes each)

| Day | What students do |
| --- | --- |
| Day 1: Files, folders, and your first repository | A File Explorer practice (paths, file extensions), the Three Places sort, four missions in a practice GitHub Desktop (create a file, commit, commit again, publish), and an exit ticket |
| Day 2: Pull, undo, and Unity on your own | Pull a change from GitHub and undo a commit (three missions), Commit Detective, a commit-or-ignore sort for a Unity project, choosing the Unity Git ignore, six Unity missions, and an exit ticket |
| Day 3: Working in a group | Team missions (rejected push, pull and merge, a conflict), folder ownership, a team repo agreement, Repo Rescue, and an exit ticket |
| My results | Name and class period, a completion status, the turn-in steps, and a Word download |

Use it beside the lesson plan: after students practice a step here, do the same step for
real in the real File Explorer, GitHub Desktop, and Unity.

## Turning work in on Google Classroom

A web page cannot upload a file into Google Classroom for a student, so the site makes the
hand-off as short as possible:

1. On the My results page the student types a name and class period, then clicks
   **Download my completion file (Word)**.
2. They click **Open Google Classroom** and open your assignment.
3. They choose Add or create, then File, pick the downloaded file, and click Turn in.

The Word file shows: name, class period, **COMPLETE** or **NOT COMPLETE YET**, activities
finished, points, the date, each activity with its score and the date it was finished, the
team repo agreement, and a completion code.

**Verify page.** At `#/verify` (linked in the footer as "Teacher: verify a completion
file"), type the name, period, activities finished, points, date, and code printed in the
file. If they match, the numbers were not edited. This is only a quick check against
casual edits, because the code is computed by the page's own code. Use Classroom's
turn-in time and your own check of a few activities for anything that matters.

Progress is saved only in each student's own browser (localStorage), under the key
`fgl:v1`. The key never changes, so uploading a new version of the site does not erase
progress. On a shared computer, students should press Start over on the My results page.

## How the practice GitHub Desktop works

The practice windows run a small simulator, not the real app. It is deliberately simple:

- One branch (main) and one remote (GitHub).
- Fetch is needed to see new work on GitHub, like in GitHub Desktop.
- Push is rejected when GitHub has work the student does not have yet.
- Pull merges automatically unless the same line was changed on both sides.
- Revert only works on the newest commit that touched a file.
- It only handles small text files, and merges line by line only when the file has the
  same number of lines on both sides. The real app is smarter, so tell students that real
  conflicts can look a little different.
- GitHub Desktop menus change between versions, so check the real app before class.

## Changing the content

- Questions, sorting cards, and missions are all in `activities.js`.
- The mock GitHub Desktop is `simui.js`, and the simulator behind it is `engine.js`.
- The completion file and code are in `results.js`.
- Colors and layout are in `style.css`.
