# First birthday invite

A phone-first invitation page for a one-year-old girl's birthday party, for family and friends.

- `index.html` is the real page: one scrolling invitation a guest opens on a phone, in the Blush and gold theme. It uses `styles.css`, `app.js`, `logic.js` and `storage.js`, and takes every word, date and photo name from `content.js`.
- `mockup/index.html` is the mockup the page was built from: seven screens side by side, with three colour themes to compare.

The mockup has example content. The page has the real details; the photos are still to come (see "Still needed" below).

## Status

- Mockup with example content: done.
- Real page: built (Blush and gold, our own page), with the real details in `content.js`.
- Still needed: see the list below.
- Where replies are saved: RSVPs and wishes stay in the guest's own browser for now, and both forms say so. A Google Sheet adapter is the next step; it replaces `storage.js` and nothing else.
- Hosting: GitHub Pages, as a project site. All paths are relative, and `.nojekyll` is at the root.

## Change the content

Open `content.js` in any text editor. It has one entry per thing on the page, each with a comment saying what it is:

- `name`, `signOff`, `venue`, `address`, `mapUrl` (a Google Maps link).
- `start`: date and start time in one value, in Ulaanbaatar time, kept in this exact shape: `'2026-12-19T18:00:00+08:00'`. The cover, the calendar, the countdown and the calendar file all come from it.
- `durationHours`: how long the party lasts. The calendar file's end time, the "party is over" line and the `{hours}` in the programme chip all use it.
- `rsvpBy`, `rsvpPrompt` and `rsvpPromptNoDate`: `rsvpBy` is `''` for no reply-by date, and the page then shows `rsvpPromptNoDate`. With a date such as `'2026-12-16'`, it shows `rsvpPrompt`, where `{date}` becomes "12-р сарын 16", in "Хариугаа {date} хүртэл өгнө үү." "хүртэл" takes the date as it is, so any date reads right.
- `contact`: the name and phone number guests call. With `phone: ''` (now) there is no contact line, and the "not sent yet" line names nobody. When a phone is set, it shows under the reply form as a call link and in the "not sent yet" line, with no code change.
- `photos` and `firstYear`: file names under `photos/`. Put the photos there with those names (`cover.jpg`, `wide.jpg`, `month-01.jpg` … `month-12.jpg`). Until a file is there, its dashed placeholder box shows.
- `facts`, `programme`, `wishes` (the example wishes shown before any guest writes one).
- `music`: `null` for no music, or a file such as `'music/song.mp3'`. The music button only appears when a file is named, and it stays off until the guest turns it on.
- `text`: every other word on the page, the Mongolian draft copy below included, and how dates are written (`dateWords`). `{name}` in a text becomes her name.
- `text.thanks`: the thank-you lines after a send. `kept` shows while replies stay on the guest's phone (now); `sent` shows once the Google Sheet adapter sends them.

Keep the quotes and the commas at line ends.

One more place: the cover in `index.html` carries the name, date, venue, address and the parents' names as plain text, for a phone whose browser never runs the script. When you change those in `content.js`, change them there too. `npm test` fails if the two differ.

GitHub runs `npm test` on every push and pull request. A red cross after editing `content.js` usually means the cover's fallback text in `index.html` needs the same edit.

A guest's own link is the page address plus `?to=` and their name, for example `…/first-birthday-invite/?to=Батаа`. The cover then reads "Хүндэт Батаа танд урилга ирлээ". Without it, the cover reads "Танд урилга ирлээ".

## Preview locally

The page uses JavaScript modules, so it must be served, not opened as a file:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000/> (and <http://localhost:8000/mockup/> for the mockup). Use your browser's phone view to see it at phone width.

## Tests

```sh
npm test
```

Runs the `node --test` tests in `test/` for the logic in `logic.js`: the month calendar, the written-out date, the countdown, the calendar file, the guest name from the link, the form input limits, the saved-wish checks and the thank-you choice. `test/fallback.test.js` checks that the cover text in `index.html` matches `content.js`. There are no dependencies to install.

## Still needed

- Photos: the cover, the wide photo and one per month. Until they are in `photos/`, the dashed placeholder boxes show.
- Confirmation of the programme: the evening times in `content.js` are a draft.

## Sections

1. **Cover.** The guest's own name, her photo in a circle, her name, the date written out, and the "Урилга нээх" button.
2. **Invitation.** A wide photo, the invitation line and a short verse.
3. **Date, countdown, place.** Month calendar with the day marked, start time, countdown, the venue and how to find it, map and add-to-calendar buttons.
4. **Programme.** Six items, each with its own time.
5. **Her first year.** One photo a month and three small facts.
6. **Gift line and wishes.** No bank details. Wishes are kept as letters for her to read at 18.
7. **RSVP and sign-off.** Coming or not, number of adults and children, food notes, a reply-by date when one is set, the parents' names.

## Copy (Mongolian drafts, to proofread)

| Section | Mongolian | Meaning |
|---|---|---|
| Cover greeting | Хүндэт [зочны нэр] танд урилга ирлээ | Dear [guest], an invitation has arrived for you |
| Cover title | [НЭР] · 1 НАС ХҮРЛЭЭ | [Her name] has turned one |
| Open button | Урилга нээх | Open the invitation |
| Photo title | НЭГ НАСНЫ ОЙ | First birthday |
| Invitation line | Бидний хайрт охин {name} нэг нас хүрч байна. Анхны төрсөн өдрийн баярт нь та бүхнийг гэр бүлийн хамт хүрэлцэн ирэхийг урьж байна. | Our beloved daughter is turning one. We invite you and your family to her first birthday. |
| Gift line | Таны ирэх нь бидэнд хамгийн сайхан бэлэг. | Your coming is the best gift. |
| Wishes prompt | Охиныг маань 18 нас хүрэхэд нь унших ерөөлөө үлдээгээрэй. | Leave a wish for our daughter to read when she turns 18. |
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

Chosen: Blush and gold. On the real page the text colours are a little darker than in the mockup so every text reaches 4.5:1 contrast: accent `#a34560`, muted `#765f5a`, gold `#7f6226`.

## Ideas taken from research

- **Keep it to one or two hours, around her nap.** Babies get fussy in longer parties. Sources: [Pampers](https://www.pampers.com/en-us/toddler/parenting-life/article/your-babys-first-birthday), [Evite](https://www.evite.com/blog/inspiration-ideas/babys-1st-birthday-party-guide/).
- **Send it about three weeks ahead; ask for replies 10 to 14 days before.** Source: [Evite](https://www.evite.com/blog/inspiration-ideas/babys-1st-birthday-party-guide/).
- **Ask about food needs in the RSVP.** Source: [Adobe Express](https://www.adobe.com/in/express/discover/messages/invitation/birthday/first).
- **Put her photo on the invite and state the gift preference on it.** Sources: [Greetings Island](https://www.greetingsisland.com/blog?p=2522), [Shutterfly](https://www.shutterfly.com/ideas/?p=40366).
- **A monthly photo timeline and first-year facts.** Sources: [Hallmark](https://ideas.hallmark.com/?p=291871), [Minted](https://www.minted.com/lp/first-birthday-party-ideas).
- **Wishes as a time capsule, opened at 18.** Sources: [Greenvelope](https://www.greenvelope.com/blog/?p=20538), [Cradlewise](https://cradlewise.com/en-CA/blog/10-creative-ways-to-document-baby-milestones).
- **Themes popular for girls in 2026:** berry, "Onederful" pink with flowers, bunny, pastel fairytale. Sources: [The Bash](https://www.thebash.com/articles/1st-birthday-party-themes), [Minted](https://www.minted.com/lp/girl-first-birthday-party-ideas), [Paperless Post](https://www.paperlesspost.com/blog/first-birthday-party-themes-and-ideas/).
- **Plan the food for the adults.** A one-year-old's guests are mostly grown-ups. Source: [Hallmark](https://ideas.hallmark.com/articles/birthday-ideas/1st-birthday-ideas/).

No ready Mongolian wording for a first-birthday invite turned up in the search, so the Mongolian copy above is written from scratch.

## Where to build it

Two routes:

- **eventy.mn.** Its basic package is 30,000₮ for one event, as read from its package page in December 2026. The package lists 20+ templates, guest replies with head count, 10 photos and one song, map, programme, gift account and wishes. The site also advertises a guest's own name on each invite; the package page does not say whether that is included. It is free to create and try, and you pay once you are happy with it. The limits: its templates, and 10 photos, so the 12-month strip would be one collage image.
- **Our own page.** This mockup turned into a real page. Full control of the look and sections; the RSVP and wishes need somewhere to be saved.

Decided: our own page, in Blush and gold, hosted on GitHub Pages.

## Still needed

1. Her name and the parents' names for the sign-off.
2. Date, start time and venue, with floor, parking and a map link.
3. Photos: one portrait for the cover, one wide, and one per month if the first-year strip stays.
4. Reply-by date for RSVPs.
5. The storage adapter that saves RSVPs and wishes to the Google Sheet.
