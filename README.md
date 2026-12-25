<div align="center">

<img src="public/bd-gov.png" alt="Government of Bangladesh emblem" height="84">&nbsp;&nbsp;&nbsp;<img src="public/logo.png" alt="Sustainable Campus Initiative logo" height="84">

# Kaliganj Primary School Map

**All primary schools of Kaliganj at a glance**

Survey results for all 129 government primary schools in Kaliganj, Gazipur, on an interactive map.<br>
A Sustainable Campus Initiative (SCI) project of the Upazila Administration.

### [Open the website → kaliganj-schools.vercel.app](https://kaliganj-schools.vercel.app)

![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)
![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Leaflet](https://img.shields.io/badge/Leaflet-1.9-199900?logo=leaflet&logoColor=white)
![Turso](https://img.shields.io/badge/Database-Turso%20(libSQL)-0B5D53)

[![Home page: union map of Kaliganj with every school marked](docs/images/home.webp)](https://kaliganj-schools.vercel.app)

</div>

## Contents

- [About the project](#about-the-project)
- [The survey in numbers](#the-survey-in-numbers)
- [What visitors can do](#what-visitors-can-do)
- [What administrators can do](#what-administrators-can-do)
- [Update the data](#update-the-data)
- [How it works](#how-it-works)
- [Run it on your computer](#run-it-on-your-computer)
- [Settings](#settings)
- [Publish it](#publish-it)
- [Import photos from KoboToolbox](#import-photos-from-kobotoolbox)
- [Project structure](#project-structure)
- [Database](#database)
- [Privacy and security](#privacy-and-security)
- [Known limits](#known-limits)
- [Data sources](#data-sources)
- [Credits](#credits)

## About the project

In August 2026 the Sustainable Campus Initiative surveyed every government primary school in Kaliganj Upazila through KoboToolbox. The result was a spreadsheet with thousands of columns, which is hard for a decision maker to read.

This website turns that spreadsheet into something anyone can use. It answers three questions:

1. **Where is the problem?** Schools appear on a union map, coloured by any school-level answer.
2. **How big is it?** Each question shows how many schools said yes, partly or no.
3. **What does the school itself ask for?** Needs, problems and comments are listed under each school's name.

The public pages are in Bangla.

## The survey in numbers

These are the figures as first loaded from the survey. Administrators can update them on the website.

| | |
|---|---:|
| Government primary schools | 129 |
| Unions and municipality | 7 + 1 |
| Students | 17,843 (9,419 girls, 8,424 boys) |
| Teachers working | 763 of 909 approved posts |
| Survey topics | 13 |
| Questions | 182 |
| School answers published | 22,422 |
| Needs written by schools | 736 |

<details>
<summary><b>The 13 topics</b></summary>

| Topic | Questions |
|---|---:|
| Support for children with special needs | 10 |
| Buildings and classrooms | 18 |
| Water, toilets and hygiene | 19 |
| Safety and boundary wall | 18 |
| Playground, sports and access road | 20 |
| Digital education | 19 |
| ICT lab, library and teaching materials | 17 |
| Student welfare and nutrition | 16 |
| School diary | 2 |
| Report card and examinations | 5 |
| Co-curricular activities and clubs | 11 |
| Governance and community | 15 |
| Environment and campus | 12 |

</details>

<details>
<summary><b>Schools by union</b></summary>

| Union | Schools |
|---|---:|
| Moktarpur | 24 |
| Baktarpur | 17 |
| Jangalia | 17 |
| Nagari | 16 |
| Jamalpur | 15 |
| Kaliganj Municipality | 15 |
| Tumulia | 14 |
| Bahadursadi | 11 |

</details>

## What visitors can do

| Page | Address | What it shows |
|---|---|---|
| Map | `/` | Union map with every located school. Search by name or EMIS code, filter by union, and colour the map by any school-level question. Road and satellite views, full screen, and a tour through the unions. |
| Topics | `/parts` | The 13 topics, enrolment by class, children in the catchment area, and students without essential items. |
| Question | `/questions/3-Q1` | One question: totals, comparison by union, and every school's answer with its comment. Urgent schools come first. |
| All schools | `/schools` | A table that can be searched, filtered and sorted, with a CSV download for Excel. |
| School | `/schools/sci0001` | One school in full: location and directions, students, teachers, urgent issues, all answers, needs, comments and approved photos. |
| Needs and comments | `/comments` | What schools wrote, searchable by word, union and topic. |
| Sources | `/about` | Where the data comes from, what is left out, and which locations still need checking. |

<table>
<tr>
<td width="50%"><img src="docs/images/map-question.webp" alt="Map coloured by which schools have a boundary wall"><br><b>Any question on the map.</b> Here: which schools have a boundary wall.</td>
<td width="50%"><img src="docs/images/school.webp" alt="Page of one school with facts and satellite map"><br><b>One page for each school,</b> with its location and all its answers.</td>
</tr>
<tr>
<td><img src="docs/images/topics.webp" alt="The 13 survey topics"><br><b>13 topics,</b> from classrooms to clubs.</td>
<td><img src="docs/images/comments.webp" alt="Needs listed under each school's name"><br><b>Needs and comments,</b> under the school that wrote them.</td>
</tr>
</table>

**Colours follow meaning, not the word "yes".** For a question such as "Are there cracks in the building?", yes is the bad answer, so it is shown as a problem. Every colour also has a sign (`✓` `~` `!`), so it can be read without seeing colour.

## What administrators can do

Sign in at `/admin`. No code or new deployment is needed: a saved change appears on the website straight away.

- **Schools:** edit names, students, teachers, class figures, every answer, needs and comments. Add a new school, or hide one without losing its data.
- **Locations:** paste a Google Maps link, type coordinates, use the phone's position at the school, or tap the map. Positions outside Kaliganj are refused.
- **Photos:** upload photos, or approve the ones imported from KoboToolbox. Nothing is public before approval.
- **Website text:** title, office name, footer names, links and portraits, and the upazila totals, at `/admin/settings`.
- **Password:** change it at `/admin/settings`. Other devices are signed out.
- **History:** each edit keeps the old and the new value.

## Update the data

1. Open `/admin` and sign in.
2. Select a school. Schools whose location needs checking are at the top of the list.
3. Change what is needed and save. The website shows it at once.

**To correct a location,** open the school in `/admin` and use one of these:

- Paste a Google Maps link of the school.
- Type the latitude and longitude.
- Stand at the school and use the phone's position.
- Tap the right place on the map.

**To add a school,** use the form on the `/admin` page. **To hide a school,** use the button at the end of its edit page. Its data is kept and can be shown again.

## How it works

```mermaid
flowchart LR
  K[KoboToolbox survey] -->|cleaned once| J[data/*.json]
  J -->|npm run db:setup| D[(Turso database)]
  K -->|npm run photos| D
  A[Admin pages] -->|edits| D
  D --> N[Next.js on Vercel]
  N --> V[Visitors]
```

- **The JSON files fill an empty database once.** After that the database is the original, and later deployments never overwrite an administrator's edits.
- **Pages are cached** for up to an hour. Saving in `/admin` clears the cache at once.
- **The union map needs no map service.** Boundaries are stored in `data/unions.json`. Road and satellite pictures load only when chosen, or on a school's page.

| Part | Used for |
|---|---|
| [Next.js](https://nextjs.org) 16 (App Router), [React](https://react.dev) 19, TypeScript | Website and admin |
| [Turso](https://turso.tech) through `@libsql/client` | Online database. A local file is used on your own computer. |
| [Leaflet](https://leafletjs.com) | Maps |
| [sharp](https://sharp.pixelplumbing.com) | Making photos smaller and removing their GPS details |
| [Vercel](https://vercel.com) | Hosting, in the Singapore region |

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer. No online account is needed.

```bash
git clone https://github.com/tauhidsarker111/SCI-Sustainable-Campus-Initiative-Primary-School-Survey.git
cd SCI-Sustainable-Campus-Initiative-Primary-School-Survey
npm install
npm run db:setup
npm run dev
```

Open http://localhost:3000. The data is in a file named `local.db`.

To use the admin pages, copy `.env.example` to `.env.local` and set `ADMIN_PASSWORD` to at least 10 characters. Then start the site again.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the site for development |
| `npm run build` and `npm start` | Builds and runs the finished site |
| `npm run typecheck` | Checks the TypeScript code |
| `npm run db:setup` | Creates the tables and loads the survey once |
| `npm run photos` | Imports survey photos from KoboToolbox |

**To use the online database from your computer,** put its `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in `.env.local`. Your computer then reads and changes that database, so be careful if it is the live one. Edits made earlier in `local.db` are not copied online.

> [!WARNING]
> `npm run db:setup -- --force` loads the original survey again and **overwrites edits** made in `/admin`.

## Settings

Set these in `.env.local` on your computer, or under **Environment Variables** in Vercel. Never put real values in this repository.

| Name | Needed | Meaning |
|---|---|---|
| `TURSO_DATABASE_URL` | Online | Database address, starting with `libsql://`. Empty means `local.db`. |
| `TURSO_AUTH_TOKEN` | Online | Database token with read and write access |
| `ADMIN_PASSWORD` | For `/admin` | At least 10 characters. If it is missing or shorter, sign-in stays closed. |
| `SITE_LIVE` | Optional | `1` lets Google show the site. Otherwise it stays out of search. |
| `KOBO_TOKEN` | Photos only | KoboToolbox API key. Keep it on your computer, never in Vercel. |
| `KOBO_ASSET`, `KOBO_BASE` | Optional | KoboToolbox project and server |

## Publish it

1. Import this repository in [Vercel](https://vercel.com/new).
2. Add a Turso database under **Storage**. Vercel then sets the two `TURSO_` values itself.
3. Add `ADMIN_PASSWORD` under **Environment Variables**, then deploy.

The first deployment loads the survey into the empty database. After that, every push to `main` publishes the site again. A changed setting takes effect only after **Deployments > Redeploy**. If the database settings are missing, the build stops with a clear message instead of publishing an empty site.

The site also runs on any server with Node.js 22, using `npm run build` and `npm start`.

## Import photos from KoboToolbox

1. Copy your API key from **Account Settings > Security** in KoboToolbox.
2. Put it beside `KOBO_TOKEN=` in `.env.local`. To send photos to the live site, that file also needs the live site's two `TURSO_` values.
3. Run `npm run photos`. If it stops, run it again: finished photos are skipped.
4. Approve the photos in `/admin`.

Signatures, team photos and photos from the special-needs part are never imported.

## Project structure

```text
app/                 Pages
  page.tsx             Home page with the map
  schools/             School table and school pages
  parts/, questions/   Results by topic and by question
  comments/, about/    Needs and comments, sources
  admin/               Sign-in, editing and site settings
  api/                 Serves photos stored in the database
components/          Map, table, forms and footer
data/                Survey data, questions and union boundaries (JSON)
lib/                 Database, sign-in, shared labels and schema.sql
scripts/             Database setup and photo import
public/              Logos and portraits
docs/images/         Pictures in this README
```

## Database

Defined in [`lib/schema.sql`](lib/schema.sql).

| Table | Holds |
|---|---|
| `schools` | Name, union, EMIS code, location and figures |
| `answers` | One row per school and question: answer, condition, priority, details, comment |
| `needs`, `notes` | Needs in order of importance; problems and planned actions |
| `photos`, `assets` | School photos and footer portraits |
| `settings` | Website text, upazila totals and the password hash |
| `edits`, `location_log` | History of changes |
| `login_attempts` | Recent failed sign-ins |

## Privacy and security

**Left out of this repository and the website:** student names and roll numbers, phone numbers, email addresses, and the names of data collectors. Types of special need are shown only as upazila totals, because one child could be recognised at school level. **Never add the original survey Excel file to this repository.** `.gitignore` already blocks `.xlsx`, `.csv`, `.env` and database files.

**Admin access:** a password chosen on the website is stored only as a salted scrypt hash. Sessions end after 12 hours. After 8 wrong passwords from one address, sign-in is blocked for 15 minutes. Every change checks the sign-in again on the server.

**Forgot the password?** Change `ADMIN_PASSWORD` in Vercel and redeploy. The new value then works.

## Known limits

- Answers are what each school reported. They have not all been checked on site.
- 111 of the 129 schools have the survey's own GPS position. In the original data 13 positions came from a web search, 1 is approximate and 4 are missing. `/about` shows the current list.
- Union boundaries are simplified and are not legal boundaries.
- There is one shared admin password, so the history shows what changed but not who changed it.
- Vercel's free Hobby plan is for personal, non-commercial use. Check the terms before treating the site as an official government service.

## Data sources

- **Survey:** Sustainable Campus Initiative (SCI), Kaliganj, August 2026
- **Union boundaries:** Bangladesh Bureau of Statistics and OCHA, through [geoBoundaries](https://www.geoboundaries.org) (CC BY 3.0 IGO), simplified
- **Road map:** © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors
- **Satellite pictures:** Esri World Imagery

## Credits

- **Implemented by:** [A.T.M Kamrul Islam](https://atmkamrulislam.site/), Upazila Nirbahi Officer, Kaliganj, Gazipur
- **Developed by:** [Tauhid Sarker](https://tauhidsarker.info/)

This repository has no licence file yet. Please ask before reusing the code or the data.
