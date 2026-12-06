// =====================================================================
//  EVERYTHING ON THE INVITATION PAGE IS WRITTEN HERE.
//
//  Change the text between the quotes '...' and save the file.
//  Keep the quotes, the commas at line ends and the brackets as they are.
//  All of it is EXAMPLE content for now: replace it with the real details.
//
//  {name} anywhere in a text is replaced with her name below.
// =====================================================================

export default {
  // Her name, as it is written. The cover shows it in capitals.
  name: 'Номин',

  // Date and start time, Ulaanbaatar time. Keep this exact shape:
  // 'YEAR-MONTH-DAYTHOUR:MINUTE:00+08:00'. The page writes it out in words,
  // draws the calendar, runs the countdown and makes the calendar file.
  start: '2027-03-13T12:00:00+08:00',

  // How long the party lasts, in hours (1.5 is an hour and a half). Used by
  // the calendar file, the "party is over" line and {hours} in the programme.
  durationHours: 2,

  // The parents' names in the sign-off.
  signOff: 'Аав Тэмүүлэн, ээж Сарнай',

  // The place.
  venue: '«Солонго» танхим, 3 давхар',
  address: 'Улаанбаатар · байрны урд талд зогсоолтой',
  // Link opened by "Байршил харах": a Google Maps link to the venue.
  mapUrl: 'https://maps.google.com/?q=Ulaanbaatar',

  // Reply-by date (YEAR-MONTH-DAY). In rsvpPrompt below, {date} becomes
  // "3-р сарын 1". "хүртэл" takes the date as it is, so any date works.
  rsvpBy: '2027-03-01',
  rsvpPrompt: 'Хариугаа {date} хүртэл өгнө үү.',

  // Whom guests call about the party. Shown under the reply form with a
  // button that dials the number, and named in the "not sent yet" line.
  // EXAMPLE ONLY: the number below is made up; put the real one here.
  contact: {
    name: 'ээж Сарнай',
    phone: '+976 0000 0000',
  },

  // Music: put an .mp3 in the music folder and write its name here,
  // for example 'music/song.mp3'. Leave it as null for no music button.
  music: null,

  // Photos: put the files in the photos folder with these names.
  // Until a photo is there, the page shows a dashed placeholder box.
  photos: {
    cover: 'photos/cover.jpg', // round portrait on the cover
    wide: 'photos/wide.jpg', // wide photo at the top of the invitation
  },

  // Her first year: one photo per month. Remove a line to drop that box.
  firstYear: [
    { label: '1 сар', photo: 'photos/month-01.jpg' },
    { label: '2 сар', photo: 'photos/month-02.jpg' },
    { label: '3 сар', photo: 'photos/month-03.jpg' },
    { label: '4 сар', photo: 'photos/month-04.jpg' },
    { label: '5 сар', photo: 'photos/month-05.jpg' },
    { label: '6 сар', photo: 'photos/month-06.jpg' },
    { label: '7 сар', photo: 'photos/month-07.jpg' },
    { label: '8 сар', photo: 'photos/month-08.jpg' },
    { label: '9 сар', photo: 'photos/month-09.jpg' },
    { label: '10 сар', photo: 'photos/month-10.jpg' },
    { label: '11 сар', photo: 'photos/month-11.jpg' },
    { label: '1 нас', photo: 'photos/month-12.jpg' },
  ],

  // Three small facts under the photos.
  facts: [
    { value: '365', label: 'өдөр' },
    { value: '8', label: 'шүд' },
    { value: '«ааваа»', label: 'анхны үг' },
  ],

  // The programme. Each row: time, what happens, and an optional note.
  programme: [
    { time: '12:00', title: 'Зочдоо угтана', note: 'Зургийн буланд зургаа авахуулна' },
    { time: '12:30', title: 'Нээлт', note: 'Аав, ээжийн талархлын үг' },
    { time: '12:45', title: 'Бялуу, лаа үлээх' },
    { time: '13:00', title: 'Зоог' },
    { time: '13:40', title: 'Дурсгалын зураг' },
    { time: '14:00', title: 'Тоглоом, чөлөөт цаг' },
  ],

  // Wishes shown before any guest writes one. Use [] for none.
  wishes: [
    { name: 'Эмээ', text: 'Эрүүл энх, инээд хөөр дүүрэн өсөөрэй, миний хонгор.' },
    { name: 'Нагац ах', text: 'Аав ээжийнхээ ачийг хариулах сайн хүн болоорой.' },
  ],

  // ---------------------------------------------------------------
  //  Words on the page. Draft Mongolian copy, to proofread.
  // ---------------------------------------------------------------
  text: {
    pageTitle: '{name} · 1 нас хүрлээ',
    greetingWithName: 'Хүндэт {guest} танд урилга ирлээ',
    greetingNoName: 'Танд урилга ирлээ',
    turnsOne: '1 НАС ХҮРЛЭЭ',
    open: 'Урилга нээх',
    // Shown in the photo boxes until the photos are in the photos folder.
    coverPhoto: 'Нүүр зураг',
    widePhoto: 'Өргөн зураг',

    photoTitle: 'НЭГ НАСНЫ ОЙ',
    invitation:
      'Бидний хайрт охин {name} нэг нас хүрч байна. Анхны төрсөн өдрийн баярт нь та бүхнийг гэр бүлийн хамт хүрэлцэн ирэхийг урьж байна.',
    verse: [
      'Инээд дүүрэн нэг жил өнгөрч',
      'Бяцхан охин маань нэг нас хүрлээ',
      'Энэ баярт өдрийг',
      'Хайртай хүмүүстэйгээ хуваалцъя.',
    ],

    // How dates are written. {year}, {month}, {day}, {weekday} and {time}
    // are filled in; {monthDay} is the monthDay line below. In `full`,
    // \u00A0 is a space the line never breaks at, so on a narrow phone the
    // day, weekday and time stay together on one line.
    dateWords: {
      weekdays: ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба'],
      weekdaysShort: ['НЯ', 'ДА', 'МЯ', 'ЛХ', 'ПҮ', 'БА', 'БЯ'], // calendar heading, Sunday first
      monthDay: '{month}-р сарын {day}',
      monthTitle: '{year} оны {month}-р сар',
      full: '{year} оны {monthDay}\u00A0·\u00A0{weekday}\u00A0·\u00A0{time}',
    },

    dateTitle: 'Болох өдөр',
    countdownTitle: 'Үлдсэн хугацаа',
    countdownUnits: ['ӨДӨР', 'ЦАГ', 'МИНУТ', 'СЕКУНД'],
    started: 'Өнөөдөр баярын өдөр! Бид таныг хүлээж байна.',
    ended: 'Баяр өндөрлөлөө. Ирсэн та бүхэнд баярлалаа!',

    placeTitle: 'Байршил',
    showMap: 'Байршил харах',
    addToCalendar: 'Календарт нэмэх',
    calendarTitle: '{name} 1 нас хүрлээ',
    // Shown under the buttons after "Календарт нэмэх" is pressed, for phones
    // whose browser does not open the calendar file. {date} and {place} are
    // filled in.
    calendarCopyNote: 'Календарт нэмэгдээгүй бол үүнийг хуулж аваарай:',
    calendarCopy: '{date}\n{place}',

    programmeTitle: 'Хөтөлбөр',
    programmeChips: ['⏱ {hours} цаг', 'Хүүхдүүдээ дагуулаад ирээрэй'],

    firstYearTitle: 'Миний анхны жил',

    giftLabel: 'Бэлэг',
    gift: 'Таны ирэх нь бидэнд хамгийн сайхан бэлэг.',

    wishesTitle: 'Ерөөл үлдээх',
    wishesPrompt: 'Охиныг маань 18 нас хүрэхэд нь унших ерөөлөө үлдээгээрэй.',
    wishName: 'Таны нэр',
    wishText: 'Ерөөл',
    wishSend: 'Ерөөл илгээх',

    rsvpTitle: 'Ирэх эсэхээ мэдэгдэх',
    coming: 'Ирнэ',
    notComing: 'Ирж чадахгүй',
    adults: 'Том хүн',
    adultsHint: 'өөрийгөө оруулан',
    children: 'Хүүхэд',
    food: 'Хоолны онцлог',
    foodHint: 'Харшил, цагаан хоол гэх мэт',
    rsvpName: 'Таны нэр',
    rsvpSend: 'Хариу илгээх',
    less: 'Хасах',
    more: 'Нэмэх',

    // The thank-you line after a guest sends a wish or a reply.
    // `kept` is used while replies stay on the guest's phone (now);
    // `sent` once replies reach the family (the Google Sheet, next step).
    thanks: {
      kept: {
        wish: 'Баярлалаа! Таны ерөөл энэ утсанд хадгалагдлаа. Бидэнд одоохондоо илгээгдээгүй.',
        coming: 'Баярлалаа! Таны хариу энэ утсанд хадгалагдлаа, бидэнд одоохондоо илгээгдээгүй.',
        notComing: 'Баярлалаа! Таны хариу энэ утсанд хадгалагдлаа, бидэнд одоохондоо илгээгдээгүй.',
      },
      sent: {
        wish: 'Баярлалаа! Таны ерөөл хадгалагдлаа.',
        coming: 'Баярлалаа! Таныг хүлээж байна.',
        notComing: 'Баярлалаа! Хариуг тань хүлээж авлаа.',
      },
    },

    // Shown on both forms while replies are kept only on the guest's phone.
    // {contactName} and {contactPhone} come from `contact` above.
    notSentYet: 'Анхаар: хариу одоохондоо зөвхөн энэ утсанд хадгалагдана, бидэнд очихгүй. Бидэнд мэдэгдэхийн тулд {contactPhone} дугаарт залгана уу ({contactName}).',
    // The line under the reply form; the number after it is a call link.
    // The name stands on its own, so the line reads right for any name.
    contactLabel: 'Асуух зүйл байвал залгана уу: {contactName},',
    sending: 'Илгээж байна…',
    sendFailed: 'Илгээж чадсангүй. Бичсэн зүйл тань хэвээр байна. Түр хүлээгээд дахин оролдоно уу.',
    errors: {
      required: 'Энэ хэсгийг бөглөнө үү.',
      name: 'Нэрээ бичнэ үү.',
      wishText: 'Ерөөлөө бичнэ үү.',
      choose: 'Ирэх эсэхээ сонгоно уу.',
      range: '0-ээс 20 хүртэлх тоо оруулна уу.',
      none: 'Хэдэн хүн ирэхийг оруулна уу.',
    },

    signOffTitle: 'ХҮНДЭТГЭСЭН',

    // On the cover, only when the browser runs no scripts at all. index.html
    // carries the same text; `npm test` checks they match.
    noScript: 'Урилгыг бүтнээр нь үзэхийн тулд JavaScript-ийг асаана уу.',

    tabs: { invitation: 'Урилга', photos: 'Зураг', rsvp: 'Хариу', wishes: 'Ерөөл' },
    tabsLabel: 'Хэсгүүд',
    musicOn: 'Хөгжим асаах',
    musicOff: 'Хөгжим унтраах',
  },
};
