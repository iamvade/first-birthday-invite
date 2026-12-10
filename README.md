# First birthday invite

A phone-first invitation page for a one-year-old girl's birthday party, for family and friends.

`index.html` is the page: one scrolling invitation a guest opens on a phone, in the Blush and gold theme. It uses `styles.css`, `app.js`, `logic.js` and `storage.js`, and takes every word, date and photo name from `content.js`.

The page has the real details and both photos. Both photos are crops of one picture; a second picture can replace `wide.jpg` (see "Still needed" below).

## Status

- Real page: built (Blush and gold, our own page), with the real details in `content.js`.
- Still needed: see the list below.
- Where replies are saved: built to go to a Google Sheet through a small Apps Script web app (`apps-script/Code.gs`). Turned on: the owner's web app address is in `content.js`, and the formula test on the real sheet passed (every test name showed as typed). With `repliesUrl: ''` replies would stay in the guest's own browser and the reply form would say so. See "Turn on replies".
- Hosting: GitHub Pages, as a project site. All paths are relative, and `.nojekyll` is at the root.

## Change the content

Open `content.js` in any text editor. It has one entry per thing on the page, each with a comment saying what it is:

- `name`, `signOff`, `venue`, `address`, `mapUrl` (a Google Maps link).
- `start`: date and start time in one value, in Ulaanbaatar time, kept in this exact shape: `'2026-12-19T18:00:00+08:00'`. The cover, the calendar, the countdown and the calendar file all come from it.
- `durationHours`: how long the party lasts. The calendar file's end time, the "party is over" line and the `{hours}` in the programme chip all use it.
- `rsvpBy`, `rsvpPrompt` and `rsvpPromptNoDate`: `rsvpBy` is `''` for no reply-by date, and the page then shows `rsvpPromptNoDate`. With a date such as `'2026-12-16'`, it shows `rsvpPrompt`, where `{date}` becomes "12-р сарын 16", in "Хариугаа {date} хүртэл өгнө үү." "хүртэл" takes the date as it is, so any date reads right.
- `contact`: the name and phone number guests call. The owner chose no phone on the page, so it is `phone: ''`: there is no contact line, and the "not sent yet" line names nobody. When a phone is set, it shows under the reply form as a call link and in the "not sent yet" line, with no code change.
- `photos`: file names under `photos/`. Put the two photos there with those names (`cover.jpg`, `wide.jpg`). Until a file is there, its dashed placeholder box shows.
- `facts` (the three small facts in "Миний анхны жил"), `programme`.
- `text.closingLine`: the warm line just before the reply form; `''` draws nothing there.
- `music`: `null` for no music, or a file such as `'music/song.mp3'`. The music button only appears when a file is named, and it stays off until the guest turns it on.
- `text`: every other word on the page, the Mongolian draft copy below included, and how dates are written (`dateWords`). `{name}` in a text becomes her name.
- `repliesUrl`: the address of the replies web app, ending in `/exec` (see "Turn on replies"). `''` keeps replies on the guest's phone.
- `text.sendFailed`, `sendRefused`, `changedNotSent`, `otherName`, `returnSent`, `returnUnsent`, `returnNotSent`, `returnKept`: the reply form's status lines (see the copy table below).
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
- `reply-flow.test.js`: the reply form's states (`replyStep` and `replyView` in `logic.js`): sending, sent, changed after a send or while sending, another name typed after a send, a second press while sending, each kind of failure, and a return visit with a reply the sheet confirmed, one whose answer never came, and one kept before replies were turned on.
- `page.test.js`: the tab bar's three tabs, the first-year facts with no month photos, the inert hidden field, the favicon, and the send button pointing at the status line, and the submit handler returning at once while a send is running.
- `fallback.test.js`: the cover text in `index.html` matches `content.js`. `content.test.js`: `repliesUrl` is empty or a web app address, every thank-you and status line is there, the refusal line does not ask to try again, and the lines that send the guest to the family all end in "хэлнэ үү".
- `contract.test.js`: the reply contract. `replies.contract.json` holds sample replies (valid ones, each kind of invalid one, a formula-looking name, each invisible character range, bodies of 4096 and 4097 characters, the same reply id twice) with the outcome both sides must give. The page's checks (`validateRsvp` in `logic.js`) and the script's (`apps-script/Code.gs`) both run against it.
- `apps-script.test.js`: the web app's `doPost` with the sheet, the lock and the answers stubbed: the header row, the cap of 300, a busy lock, an error, no `doGet`, `@OnlyCurrentDoc`, no other Google service or `eval` named, and no `appsscript.json` manifest.
- `storage.test.js`: `storage.js` over real HTTP against a local stand-in for the web app (`test/support/stand-in.js`, which runs the real `Code.gs`): saved, sent again, refused, slower than the time limit, the redirect, a cut connection, an HTML page instead of the answer, the last reply kept for a return visit, a new id for a new name and `newGuest`, which says so before the send; and with a fake `fetch`: only `{"ok":true}` counts, fixed reason codes, no cookies, the body passes the script's check.

To try the page against the stand-in by hand, run `node test/support/stand-in.js 46710` and put `http://127.0.0.1:46710/exec` in `repliesUrl` for the try only (`npm test` refuses any address that is not a web app address, so it cannot be committed by mistake).

## Still needed

- Optional: a second picture for `photos/wide.jpg`. Both photos are now the same picture (brightened and colour-corrected), cropped square for the cover and 3:2 for the wide spot.
- Confirmation of the programme: the evening times in `content.js` are a draft.

## Turn on replies

Replies go to a Google Sheet in your own Google account, through a small Apps Script web app that you deploy once. It takes about ten minutes. Until you do it, the page works and keeps each reply on the guest's phone, and says so.

Use a personal Google account, not a work or school one: an administrator there may block "Anyone" in step 5, or be able to see the sheet.

1. Open <https://sheets.new> while signed in to your personal Google account. Name the sheet, for example "Сортани 1 нас: хариу".
2. In the sheet, open **Extensions → Apps Script**.
3. Delete what is in the editor, paste the whole of [`apps-script/Code.gs`](apps-script/Code.gs), and click **Save** (the disk icon).
4. Click **Deploy → New deployment**. Next to "Select type", click the gear and choose **Web app**.
5. Set **Execute as: Me** and **Who has access: Anyone**. It must be "Anyone", not "Anyone with Google account": guests are not signed in.
6. Click **Deploy**. Google asks you to authorize. Choose your own account. Google then says "Google hasn't verified this app". That is expected: you wrote the script yourself and Google has not reviewed it. Before you go on, read what it asks for. It must say only that it wants to see and manage **spreadsheets this app is installed in** (this one spreadsheet). If the wording differs a little from this but names only this one spreadsheet, that is fine. If it mentions all your spreadsheets, Drive, Gmail, Contacts or Calendar, click **Cancel** and tell the coordinator (the person helping you set this up): the pasted code is not the code in this repository. If it is right, click **Advanced → Go to (project name) (unsafe) → Allow**.
   To undo it later: open <https://myaccount.google.com/permissions>, choose this script, and click **Remove access**.
7. Copy the **Web app URL**. It looks like `https://script.google.com/macros/s/AKfycb…/exec` and must end in `/exec`. Send it to the coordinator in a private message. Do not put it in `content.js` yourself, and do not post it anywhere yet: until the test below has passed, the address must stay private, because the page and this repository are public.
   The coordinator then tests your sheet with you:
   1. The coordinator sends test replies to your sheet from a copy of the page on their own computer, not from the public page. Each has its own name, so each makes its own row. The names are, in this order: `=1+1 Батаа`, `=HYPERLINK("https://example.com","x")`, `-2+3 Дулмаа`, `@SUM(1,1)`, `00123`, `12-19` and, last, `+1 -2 @x`.
   2. Open your sheet. A tab "Replies" has appeared, with a header row and seven rows.
   3. Look at the name in each row. Each must show exactly as typed: the same text, with no apostrophe you can see, no link, and no number or date in its place (not `2`, not a blue `x`, not `-1`, not `1`, not `123`, not a date such as 19 December). Tell the coordinator, row by row, that each name shows as typed.
   4. The coordinator changes the answer of the last name, `+1 -2 @x`, to "Ирж чадахгүй" and sends again without changing the name. That same row changes; no new row appears.
   5. If every row was right: delete the test rows (right-click the row number → Delete row) and tell the coordinator. Only then does the coordinator put the address in `content.js` and publish the page. Send the link to guests after that, not before. The test replies were sent from the coordinator's computer, so your own phone holds none of them.
   6. If any one name does not show as typed: stop, and do not send the link to anyone. In Apps Script, click **Deploy → Manage deployments**, choose your deployment and click **Archive**: the address then stops writing to the sheet. Delete the test rows. Tell the coordinator which name it was and what the cell shows.
8. To change the script later: paste the new code, save, then **Deploy → Manage deployments**, click the pencil on your deployment, set **Version: New version**, and **Deploy**. The address stays the same, so the page needs no change. (A "New deployment" would make a new address.)

If the page says "Илгээж чадсангүй…" and no row appears, check step 5, and that the address you sent ends in `/exec`. If the row does appear but the page still says "Илгээж чадсангүй…", the browser could not read the script's answer: replies are being saved, but guests are told to try again (each retry replaces their own row). If it says "Хариуг тань хүлээн авч чадсангүй…", the script refused the reply (most likely the sheet is full: see below). Tell the coordinator which phone and browser.

### Look at the sheet before the party

Read the replies in Google Sheets itself. If you download a CSV, open it with Google Sheets, not Excel: Excel may run a name such as `=…` as a formula.

Keep the Replies tab free of anything else: no notes, totals or blank-id rows below the replies. The script adds each new reply after the last row with anything in it, and every such row counts towards the 300.

Open the sheet the day before the party and on the morning of it. Rows you do not recognise, or close to 300 rows, mean someone is sending to the address who is not a guest: see the last paragraph of "What anyone with the address can and cannot do". At 300 rows, a new guest is told "Хариуг тань хүлээн авч чадсангүй. Бидэнд шууд хэлнэ үү." (We could not take your reply. Please tell us directly.)

Two rows that look like one family twice are yours to merge: delete the one you do not need. This happens when one guest replies from two browsers (a chat app's browser and later Safari, a private window, cleared history), or changes the name they typed.

### The sheet's columns

| Column | What it is |
|---|---|
| Хүлээн авсан (УБ цаг) | When the reply arrived, Ulaanbaatar time. A changed answer shows the time of the change. |
| Хариуны дугаар | The reply id: one per guest in a browser, so the guest's next answer replaces this row. |
| Нэр | The name the guest typed. |
| Хариу | "Ирнэ" (coming) or "Ирж чадахгүй" (cannot come). |
| Том хүн | Adults, 0 to 20. 0 when not coming. |
| Хүүхэд | Children, 0 to 20. 0 when not coming. |

You can sort, colour or add columns to the right; keep the first two columns as they are, because the script finds a guest's row by the reply id in column B. When a second person replies from the same phone under another name, the page gives them a new reply id, so they get a row of their own instead of replacing the first person's. As soon as they type the other name, the page says "Өөр нэрээр илгээвэл шинэ хариу болно." (sending under another name makes a new reply). A link made for another name (`?to=`) opens with that name and an empty reply, not with the reply kept on the phone.

### What anyone with the address can and cannot do

The address is not a secret. It is in `content.js`, and the repository and the page are public, so anyone can find it. With it, a person can:

- add a reply row, which the script checks exactly as the page does, or replace a row whose reply id they know (the id is 32 random hex digits, never shown on the page or in any answer);
- add rows only up to 300 in all; after that the script answers "full" to new ids (a guest can still change their answer). Bodies over 4 KB, a filled hidden field and anything that is not a reply are refused.

They cannot read the sheet or any reply: the script has no `doGet`, and its only answers are `{"ok":true}` (with `"updated"`) or `{"ok":false,"reason":"…"}`. The sheet itself stays private to your account. Text from guests is written with a leading apostrophe, so that Sheets keeps it as plain text and a name such as `=IMPORTDATA(…)` is not run as a formula; step 7 checks this on your real sheet.

If rows from strangers ever show up, delete them, and in Apps Script deploy a new deployment (a new address) and send the new address to the coordinator, who puts it in `content.js`; the old address then stops writing once you archive the old deployment in **Manage deployments**.

### Known limits

- A reply that took longer than 25 seconds is shown as not sure to have reached you, and Google may still write it. If the guest then corrects the answer and sends again, and the slow first request lands after the second one, the row keeps the older answer. This needs a very slow connection twice in a row; it is left as is.
- A shared phone: the next person who opens the invitation in the same browser sees the name and answer last sent from it, filled in. Typing their own name makes a new reply; a private window, or clearing the site's data, starts empty. Every page on the owner's GitHub Pages address (`iamvade.github.io`) shares this browser storage, so the owner's other pages there could read the kept name and reply id.
- After a second person replies from the same phone, the first person, opening the invitation again on that phone, sees the second person's reply filled in. If the first person then sends again under their own name, it makes a duplicate row, not a change to their first row: the page remembers only the name sent last. Merge the two rows in the sheet.
- A reply sent from two browsers on one phone (for example a chat app's browser and then Safari) makes two rows; see "Look at the sheet before the party".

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
| Could not send (a retry may work) | Илгээж чадсангүй. Бичсэн зүйл тань хэвээр байна. Интернэтээ шалгаад дахин дарна уу. Хэд дахин оролдсон ч бүтэхгүй бол бидэнд шууд хэлнэ үү. | Could not send. What you wrote is still here. Check your internet and press again. If it still fails after several tries, tell us directly. |
| Refused (a retry will not work) | Хариуг тань хүлээн авч чадсангүй. Бидэнд шууд хэлнэ үү. | We could not take your reply. Please tell us directly. |
| Changed after sending | Өөрчлөлт хараахан илгээгдээгүй байна. Доорх товчийг дарж илгээнэ үү. | Your change has not been sent yet. Press the button below to send it. |
| Another name typed after sending | Өөр нэрээр илгээвэл шинэ хариу болно. | Sending under another name makes a new reply. |
| Back, reply saved | Таны хариу бидэнд ирсэн байна. Өөрчлөх бол доорх хэсгийг засаад дахин илгээнэ үү. | Your reply has reached us. To change it, edit the form below and send again. |
| Back, answer to a send never came | Таны хариу бидэнд хүрсэн эсэх баттай биш байна. Доорх товчийг дарж дахин илгээнэ үү. | We are not sure your reply reached us. Press the button below to send it again. |
| Back, kept before replies were turned on | Таны хариу бидэнд хараахан илгээгдээгүй байна. Доорх товчийг дарж илгээнэ үү. | Your reply has not reached us yet. Press the button below to send it. |
| Back, replies kept on the phone | Таны хариу энэ утсанд хадгалагдсан байна, бидэнд одоохондоо илгээгдээгүй. Өөрчлөх бол доорх хэсгийг засаад дахин илгээнэ үү. | Your reply is kept on this phone and has not been sent to us yet. To change it, edit the form below and send again. |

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
