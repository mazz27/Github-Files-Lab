# Files and GitHub Lab

An interactive practice site for the 3-day "Files, Folders, and GitHub" assignment.
Students practice file paths, folders, local versus cloud files, and the full GitHub
Desktop cycle (create, commit, publish, push, pull, revert, merge, conflicts) in safe
practice copies, then explain what they learned in their own words. It teaches GitHub
Desktop only, with no command line. Nothing on the site touches students' real files,
and nothing is sent anywhere.

There is no build step and no outside service. Every file here is served as is by
GitHub Pages, so it works on school networks that block other sites.

## Publish it

1. Create a new public repository on GitHub.
2. Upload every file in this folder to the root of the repository, on the `main` branch.
3. Open Settings > Pages. Under "Build and deployment", choose "Deploy from a branch",
   select `main` and `/ (root)`, and save.
4. After a minute the site is live at
   `https://YOUR-NAME-OR-ORG.github.io/REPOSITORY-NAME/`.

## What is on the site

22 activities worth 103 points. Plan about 1 hour 55 minutes in all, spread over the three days. Each day's work happens on its own branch: `day1-yourname`, `day2-yourname`, and `day3-yourname`.

| Day | About | What students do |
| --- | --- | --- |
| Day 1: Files, folders, and your first branch | 35 min | File Explorer practice (address bar, paths, extensions), a working File Explorer where they organize a messy Downloads folder, the Three Places sort, seven missions in a practice GitHub Desktop (make the `day1` branch, commit files separately, discard a change, publish, push), a rating of six commit messages, two written explanations, and a four-question exit ticket |
| Day 2: Pull, undo, and Unity on your own branch | 40 min | Six missions on fetch, pull, a refused revert, a revert, an automatic merge, and push; one Commit Detective history; a commit-or-ignore sort; choosing the Unity Git ignore; ten Unity missions (commit, publish, make the `day2` branch, commit, publish the branch, recover, build, rename, push); two written explanations; and a four-question exit ticket |
| Day 3: Working in a group | 40 min | Eight team missions (make the `day3` branch, merge it into main, rejected push, pull and merge, a conflict, push), folder ownership, ordering two team routines, a team repo agreement, six decisions in "A week with your team", seven Repo Rescue problems, two written explanations, and a three-question exit ticket |
| My results | | Name and class period, a completion status, the turn-in steps, and a Word download |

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
students' written explanations, the team repo agreement, and a completion code.

**Verify page.** At `#/verify` (linked in the footer as "Teacher: verify a completion
file"), type the name, period, activities finished, points, date, and code printed in the
file. If they match, the numbers were not edited. This is only a quick check against
casual edits, because the code is computed by the page's own code. Use Classroom's
turn-in time and your own reading of the written answers for anything that matters.

Progress is saved only in each student's own browser (localStorage), under the key
`fgl:v1`. The key never changes, so uploading a new version of the site does not erase
progress. On a shared computer, students should press Start over on the My results page.

The results page also has three boxes where students type the branch names they used on Days 1, 2, and 3 in their real repositories. They appear in the Word file so you can look for them on GitHub.

The written explanations are not graded by the site. They are there for you to read.

## How the practice GitHub Desktop works

The practice windows run a small simulator, not the real app. It is deliberately simple:

- One branch (main) and one remote (GitHub).
- Fetch is needed to see new work on GitHub, like in GitHub Desktop.
- Push is rejected when GitHub has work the student does not have yet.
- Pull merges automatically unless the same line was changed on both sides, and it is
  blocked when the student has uncommitted changes to a file that is coming in.
- Revert only works on the newest commit that touched a file.
- It only handles small text files, and merges line by line only when the file has the
  same number of lines on both sides. The real app is smarter, so tell students that real
  conflicts can look a little different.
- GitHub Desktop menus change between versions, so check the real app before class.

## Changing the content

- Questions, sorting cards, scenarios, written prompts, and missions are all in
  `activities.js`.
- The mock GitHub Desktop is `simui.js`, and the simulator behind it is `engine.js`.
- The completion file and code are in `results.js`.
- Colors and layout are in `style.css`.

## Undo last step
Both the GitHub Desktop practice and the File Explorer organize activity have an **Undo last step** button.
It takes back one action at a time (a commit, a branch, a push, a discard, a move, a delete) and puts the
missions back where they were, so a mistake no longer means starting over. Typing in the notepad counts as one
step. Restart practice is still there, but it asks first. Undo is for the practice only, and points already
earned stay earned.
