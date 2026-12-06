// =====================================================================
//  EVERYTHING ON THE INVITATION PAGE IS WRITTEN HERE.
//
//  Change the text between the quotes '...' and save the file.
//  Keep the quotes, the commas at line ends and the brackets as they are.
//  The programme is a draft to confirm; the photos are still to come.
//
//  {name} anywhere in a text is replaced with her name below.
// =====================================================================

export default {
  // Her name, as it is written. The cover shows it in capitals.
  name: 'Сортани',

  // Date and start time, Ulaanbaatar time. Keep this exact shape:
  // 'YEAR-MONTH-DAYTHOUR:MINUTE:00+08:00'. The page writes it out in words,
  // draws the calendar, runs the countdown and makes the calendar file.
  start: '2026-12-19T18:00:00+08:00',

  // How long the party lasts, in hours (1.5 is an hour and a half). Used by
  // the calendar file, the "party is over" line and {hours} in the programme.
  durationHours: 3,

  // The parents' names in the sign-off.
  signOff: 'Аав Оргил, ээж Мөнхсолонго',

  // The place.
  venue: 'Koko Kids House',
  address: 'Зайсан, Богд уулын энгэрт Дугуй цагааны 2 зогсоол өнгөрөөд Хан голомт хотхон',
  // Link opened by "Байршил харах": a Google Maps link to the venue.
  mapUrl: 'https://www.google.com/maps?q=VW83+M62+koko+kids+house,+HUD+-+22+khoroo,+Ulaanbaatar+17022&ftid=0x5d96950060596089:0x110c4dddf199cf65',

  // Reply-by date (YEAR-MONTH-DAY), or '' for none. With a date the page
  // shows rsvpPrompt, where {date} becomes "12-р сарын 16" ("хүртэл" takes
  // the date as it is, so any date works); with '' it shows rsvpPromptNoDate.
  rsvpBy: '',
  rsvpPrompt: 'Хариугаа {date} хүртэл өгнө үү.',
  rsvpPromptNoDate: 'Доорх хэсгийг бөглөж хариугаа өгнө үү.',

  // Whom guests call about the party. When a phone is set, it shows under
  // the reply form as a link that dials it, and the "not sent yet" line
  // names the contact and the number. With phone: '' neither shows.
  contact: {
    name: 'ээж Мөнхсолонго',
    phone: '',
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
    { value: '6', label: 'шүд' },
    { value: '«аабаа»', label: 'анхны үг' },
  ],

  // The programme. Each row: time, what happens, and an optional note.
  programme: [
    { time: '18:00', title: 'Зочдоо угтана', note: 'Зургийн буланд зургаа авахуулна' },
    { time: '18:30', title: 'Нээлт', note: 'Аав, ээжийн талархлын үг' },
    { time: '18:45', title: 'Бялуу, лаа үлээх' },
    { time: '19:00', title: 'Зоог' },
    { time: '20:00', title: 'Дурсгалын зураг' },
    { time: '20:15', title: 'Тоглоом, чөлөөт цаг' },
  ],

  // Wishes shown before any guest writes one. Use [] for none.
  wishes: [],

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
    // {contactName} and {contactPhone} come from `contact` above; with no
    // phone set, notSentYetNoPhone shows instead.
    notSentYetNoPhone: 'Анхаар: хариу одоохондоо зөвхөн энэ утсанд хадгалагдана, бидэнд очихгүй.',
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
