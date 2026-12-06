# First birthday invite

A phone-first invitation page for a one-year-old girl's birthday party, for family and friends.

`index.html` is the page: one scrolling invitation a guest opens on a phone, in the Blush and gold theme. It uses `styles.css`, `app.js`, `logic.js` and `storage.js`, and takes every word, date and photo name from `content.js`.

The page has the real details; the photos are still to come (see "Still needed" below).

## Status

- Real page: built (Blush and gold, our own page), with the real details in `content.js`.
- Still needed: see the list below.
- Where replies are saved: built to go to a Google Sheet through a small Apps Script web app (`apps-script/Code.gs`). Until its address is in `content.js`, replies stay in the guest's own browser and the reply form says so. See "Turn on replies".
- Hosting: GitHub Pages, as a project site. All paths are relative, and `.nojekyll` is at the root.

## Change the content

Open `content.js` in any text editor. It has one entry per thing on the page, each with a comment saying what it is:

- `name`, `signOff`, `venue`, `address`, `mapUrl` (a Google Maps link).
- `start`: date and start time in one value, in Ulaanbaatar time, kept in this exact shape: `'2026-12-19T18:00:00+08:00'`. The cover, the calendar, the countdown and the calendar file all come from it.
- `durationHours`: how long the party lasts. The calendar file's end time, the "party is over" line and the `{hours}` in the programme chip all use it.
- `rsvpBy`, `rsvpPrompt` and `rsvpPromptNoDate`: `rsvpBy` is `''` for no reply-by date, and the page then shows `rsvpPromptNoDate`. With a date such as `'2026-12-16'`, it shows `rsvpPrompt`, where `{date}` becomes "12-р сарын 16", in "Хариугаа {date} хүртэл өгнө үү." "хүртэл" takes the date as it is, so any date reads right.
- `contact`: the name and phone number guests call. With `phone: ''` (now) there is no contact line, and the "not sent yet" line names nobody. When a phone is set, it shows under the reply form as a call link and in the "not sent yet" line, with no code change.
- `photos`: file names under `photos/`. Put the two photos there with those names (`cover.jpg`, `wide.jpg`). Until a file is there, its dashed placeholder box shows.
- `facts` (the three small facts in "Миний анхны жил"), `programme`.
- `text.closingLine`: the warm line just before the reply form; `''` draws nothing there.
- `music`: `null` for no music, or a file such as `'music/song.mp3'`. The music button only appears when a file is named, and it stays off until the guest turns it on.
- `text`: every other word on the page, the Mongolian draft copy below included, and how dates are written (`dateWords`). `{name}` in a text becomes her name.
- `repliesUrl`: the address of the replies web app, ending in `/exec` (see "Turn on replies"). `''` keeps replies on the guest's phone.
- `text.thanks`: the thank-you lines after a send. `kept` shows while replies stay on the guest's phone; `sent` once the sheet has saved the reply; `updated` when a guest sends again and their earlier reply is replaced.

Keep the quotes and the commas at line ends.

One more place: the cover in `index.html` carries the name, date, venue, address and the parents' names as plain text, for a phone whose browser never runs the script. When you change those in `content.js`, change them there too. `npm test` fails if the two differ.

GitHub runs `npm test` on every pull request and every push to `main`. A red cross after editing `content.js` usually means the cover's fallback text in `index.html` needs the same edit.

A guest's own link is the page address plus `?to=` and their name, for example `…/first-birthday-invite/?to=Батаа`. The cover then reads "Хүндэт Батаа танд урилга ирлээ". Without it, the cover reads "Танд урилга ирлээ".

## Preview locally

The page uses JavaScript modules, so it must be served, not opened as a file:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000/>. Use your browser's phone view to see it at phone width.

## Tests

```sh
npm test
```

Runs the `node --test` tests in `test/*.test.js`. There are no dependencies to install.

- `logic.test.js`: the logic in `logic.js`: the month calendar, the written-out date, the countdown, the calendar file, the guest name from the link, the form input limits, the reply prompt, the "not sent yet" line and the thank-you choice.
- `fallback.test.js`: the cover text in `index.html` matches `content.js`. `content.test.js`: `repliesUrl` is empty or a web app address, and every thank-you line is there.
- `contract.test.js`: the reply contract. `replies.contract.json` holds sample replies (valid ones, each kind of invalid one, a formula-looking name, an oversized body, the same reply id twice) with the outcome both sides must give. The page's checks (`validateRsvp` in `logic.js`) and the script's (`apps-script/Code.gs`) both run against it.
- `apps-script.test.js`: the web app's `doPost` with the sheet, the lock and the answers stubbed: the header row, the cap, a busy lock, an error, no `doGet`.
- `storage.test.js`: `storage.js` over real HTTP against a local stand-in for the web app (`test/support/stand-in.js`, which runs the real `Code.gs`): saved, sent again, refused, slower than the time limit, the redirect, a cut connection, an HTML page instead of the answer.

To try the page against the stand-in by hand, run `node test/support/stand-in.js 46710` and put `http://127.0.0.1:46710/exec` in `repliesUrl` for the try only (`npm test` refuses any address that is not a web app address, so it cannot be committed by mistake).

## Still needed

- Photos, two: the cover portrait and one wide photo. Until they are in `photos/`, the dashed placeholder boxes show.
- Confirmation of the programme: the evening times in `content.js` are a draft.
- Turning on replies: the owner's steps in "Turn on replies" below.

## Turn on replies

Replies go to a Google Sheet in your own Google account, through a small Apps Script web app that you deploy once. It takes about ten minutes. Until you do it, the page works and keeps each reply on the guest's phone, and says so.

1. Open <https://sheets.new> while signed in to your Google account. Name the sheet, for example "Сортани 1 нас: хариу".
2. In the sheet, open **Extensions → Apps Script**.
3. Delete what is in the editor, paste the whole of [`apps-script/Code.gs`](apps-script/Code.gs), and click **Save** (the disk icon).
4. Click **Deploy → New deployment**. Next to "Select type", click the gear and choose **Web app**.
5. Set **Execute as: Me** and **Who has access: Anyone**. It must be "Anyone", not "Anyone with Google account": guests are not signed in.
6. Click **Deploy**. Google asks you to authorize access: choose your account. It then warns "Google hasn't verified this app"; that is your own script, so click **Advanced → Go to … (unsafe)** and **Allow**. It asks for access to this spreadsheet only, because the script says `@OnlyCurrentDoc`.
7. Copy the **Web app URL**. It looks like `https://script.google.com/macros/s/AKfycb…/exec` and must end in `/exec`.
8. Put it in `content.js`, between the quotes of `repliesUrl: ''`, and commit. Or send it to the coordinator to put in.

### Test it

1. Open the invitation, fill in the reply form with a test name such as `=1+1 test`, and send it. The page should say "Баярлалаа! Таныг хүлээж байна." and the "not sent yet" line should be gone.
2. In the sheet, a tab "Replies" appears with a header row and your reply. The name must read `=1+1 test` as plain text, not `2`.
3. Change the answer on the same phone and send again. The page says "Баярлалаа! Хариуг тань шинэчиллээ…", and the same row changes; no new row.
4. Delete the test row (right-click the row number → Delete row) before sending the link to guests.

If the page says "Илгээж чадсангүй…" and no row appears, check step 5, and that the address in `content.js` ends in `/exec`. If the row does appear but the page still says "Илгээж чадсангүй…", the browser could not read the script's answer: replies are being saved, but guests are told to try again (each retry replaces their own row). Tell the coordinator which phone and browser.

### Change the script later

Paste the new code, save, then **Deploy → Manage deployments**, click the pencil on your deployment, set **Version: New version**, and **Deploy**. The address stays the same, so `content.js` needs no change. (A "New deployment" would make a new address.)

### The sheet's columns

| Column | What it is |
|---|---|
| Хүлээн авсан (УБ цаг) | When the reply arrived, Ulaanbaatar time. A changed answer shows the time of the change. |
| Хариуны дугаар | The reply id: one per phone (per browser), so the guest's next answer replaces this row. |
| Нэр | The name the guest typed. |
| Хариу | "Ирнэ" (coming) or "Ирж чадахгүй" (cannot come). |
| Том хүн | Adults, 0 to 20. 0 when not coming. |
| Хүүхэд | Children, 0 to 20. 0 when not coming. |

You can sort, colour or add columns to the right; keep the first two columns as they are, because the script finds a guest's row by the reply id in column B. Two guests who reply from the same phone share one row, the later answer replacing the earlier one.

### What anyone with the address can and cannot do

The address is in `content.js`, and the repository and the page are public, so anyone can find it. With it, a person can:

- add a reply row, which the script checks exactly as the page does, or replace a row whose reply id they know (the id is never shown on the page or in any answer);
- add rows only up to 300 in all; after that the script answers "full" to new ids (a guest can still change their answer). Bodies over 4 KB, a filled hidden field and anything that is not a reply are refused.

They cannot read the sheet or any reply: the script has no `doGet`, and its only answers are `{"ok":true}` (with `"updated"`) or `{"ok":false,"reason":"…"}`. The sheet itself stays private to your account. Text from guests is written as plain text, so a name such as `=IMPORTDATA(…)` is never run as a formula.

If rows from strangers ever show up, delete them, and in Apps Script deploy a new deployment (a new address) and put the new address in `content.js`; the old address then stops writing once you archive the old deployment in **Manage deployments**.

## Sections

1. **Cover.** The guest's own name, her photo in a circle, her name, the date written out, and the "Урилга нээх" button.
2. **Invitation.** A wide photo, the invitation line and a short verse.
3. **Date, countdown, place.** Month calendar with the day marked, start time, countdown, the venue and how to find it, map and add-to-calendar buttons.
4. **Programme.** Six items, each with its own time.
5. **Her first year.** Three small facts: 365 өдөр, 6 шүд, «аабаа» анхны үг.
6. **Closing line.** One warm line before the reply form.
7. **RSVP and sign-off.** Coming or not, number of adults and children, a reply-by date when one is set, the parents' names.

## Copy (Mongolian drafts, to proofread)

| Section | Mongolian | Meaning |
|---|---|---|
| Cover greeting | Хүндэт [зочны нэр] танд урилга ирлээ | Dear [guest], an invitation has arrived for you |
| Cover title | [НЭР] · 1 НАС ХҮРЛЭЭ | [Her name] has turned one |
| Open button | Урилга нээх | Open the invitation |
| Photo title | НЭГ НАСНЫ ОЙ | First birthday |
| Invitation line | Бидний хайрт охин {name} нэг нас хүрч байна. Анхны төрсөн өдрийн баярт нь та бүхнийг гэр бүлийн хамт хүрэлцэн ирэхийг урьж байна. | Our beloved daughter is turning one. We invite you and your family to her first birthday. |
| Closing line | Та бүхэнтэйгээ хамт баярлахыг тэсэн ядан хүлээж байна. | We can't wait to celebrate with you all. |
| RSVP prompt | Доорх хэсгийг бөглөж хариугаа өгнө үү. | Please fill in the form below to reply. |
| RSVP prompt with a date | Хариугаа {date} хүртэл өгнө үү. | Please reply by {date}. |
| Kids welcome | Хүүхдүүдээ дагуулаад ирээрэй | Bring your children |
| Sign-off | Хүндэтгэсэн: [the parents' names] | Respectfully, father and mother |

Verse:

> Инээд дүүрэн нэг жил өнгөрч
> Бяцхан охин маань нэг нас хүрлээ
> Энэ баярт өдрийг
> Хайртай хүмүүстэйгээ хуваалцъя.

A year full of laughter has passed, our little girl has turned one, let's share this happy day with the people we love.

Programme:

| Time | Mongolian | Meaning |
|---|---|---|
| 18:00 | Зочдоо угтана | Welcome guests, photos at the photo corner |
| 18:30 | Нээлт, аав ээжийн талархлын үг | Opening, the parents' thanks |
| 18:45 | Бялуу, лаа үлээх | Cake and candle |
| 19:00 | Зоог | Meal |
| 20:00 | Дурсгалын зураг | Group photo |
| 20:15 | Тоглоом, чөлөөт цаг | Play and free time |

## Colour themes

| Theme | Idea | Accent |
|---|---|---|
| Blush and gold | Soft pink, cream and a thin gold line | `#b85670` |
| Berry | Strawberry red, pink and leaf green | `#c8323f` |
| Garden | Sage green, cream and terracotta | `#56765a` |

Chosen: Blush and gold. On the real page the text colours are a little darker than in the first design so every text reaches 4.5:1 contrast: accent `#a34560`, muted `#765f5a`, gold `#7f6226`.

## Ideas taken from research

- **Keep it to one or two hours, around her nap.** Babies get fussy in longer parties. Sources: [Pampers](https://www.pampers.com/en-us/toddler/parenting-life/article/your-babys-first-birthday), [Evite](https://www.evite.com/blog/inspiration-ideas/babys-1st-birthday-party-guide/).
- **Send it about three weeks ahead; ask for replies 10 to 14 days before.** Source: [Evite](https://www.evite.com/blog/inspiration-ideas/babys-1st-birthday-party-guide/).
- **Ask about food needs in the RSVP.** Not used: the owner left the food note off the form. Source: [Adobe Express](https://www.adobe.com/in/express/discover/messages/invitation/birthday/first).
- **Put her photo on the invite.** Her photo is on the cover. Sources: [Greetings Island](https://www.greetingsisland.com/blog?p=2522), [Shutterfly](https://www.shutterfly.com/ideas/?p=40366).
- **A monthly photo timeline and first-year facts.** The facts are used; the monthly photos were dropped at the owner's request. Sources: [Hallmark](https://ideas.hallmark.com/?p=291871), [Minted](https://www.minted.com/lp/first-birthday-party-ideas).
- **Themes popular for girls in 2026:** berry, "Onederful" pink with flowers, bunny, pastel fairytale. Sources: [The Bash](https://www.thebash.com/articles/1st-birthday-party-themes), [Minted](https://www.minted.com/lp/girl-first-birthday-party-ideas), [Paperless Post](https://www.paperlesspost.com/blog/first-birthday-party-themes-and-ideas/).
- **Plan the food for the adults.** A one-year-old's guests are mostly grown-ups. Source: [Hallmark](https://ideas.hallmark.com/articles/birthday-ideas/1st-birthday-ideas/).

No ready Mongolian wording for a first-birthday invite turned up in the search, so the Mongolian copy above is written from scratch.

## Where to build it

Two routes:

- **eventy.mn.** Its basic package is 30,000₮ for one event, as read from its package page in December 2026. The package lists 20+ templates, guest replies with head count, 10 photos and one song, map, programme, gift account and wishes. The site also advertises a guest's own name on each invite; the package page does not say whether that is included. It is free to create and try, and you pay once you are happy with it. The limits: its templates, and 10 photos.
- **Our own page.** A page of our own, built here. Full control of the look and sections; the RSVPs need somewhere to be saved.

Decided: our own page, in Blush and gold, hosted on GitHub Pages.
