const strings = {
  app: {
    title: 'URL lengthener',
  },
  form: {
    url: {
      label: 'Long URL',
      placeholder: 'https://example.com/very/long/path',
    },
    slugLength: {
      label: 'Slug length',
      help: 'How many characters to randomly generate.',
      tooShort: (minLength: number) =>
        `This is a URL lengthener, not a shortener — the slug can't be shorter than the ${minLength}-character URL you're lengthening.`,
    },
    submit: 'Lengthen',
  },
  header: {
    myLinks: 'Мої лінки',
    logout: 'Вийти',
  },
  myLinks: {
    title: 'Мої лінки',
    empty: 'Ще немає лінків.',
    clicks: 'Кліків',
    created: 'Створено',
    qr: 'QR',
    delete: 'Видалити',
    deleteConfirm: 'Видалити цей лінк?',
  },
  qr: {
    tooLong: (length: number) => `Лінк завдовжки ${length} символів завеликий для QR-коду.`,
  },
  result: {
    longUrl: 'Your long URL',
    copy: 'Copy',
    copied: 'Copied!',
  },
  auth: {
    title: 'Log in to lengthen this URL',
    holdNotice: "Your URL is saved — finish logging in and we'll lengthen it right away.",
    login: 'Увійти',
    register: 'Зареєструватися',
    cancel: 'Cancel',
  },
  messengerFit: {
    heading: "Where your link wouldn't fit in one text field",
    totalLength: (n: number) => `Your lengthened URL will be ${n} characters long.`,
    allFit: 'Fits everywhere we checked.',
  },
  error: {
    invalid_url: 'Please enter a valid URL starting with http:// or https://',
    slug_conflict: 'That slug is already taken. Try another.',
    url_not_found: 'Long URL not found.',
    slug_length_too_short:
      "This is a URL lengthener, not a shortener — the slug can't be shorter than the URL you're lengthening.",
    slug_length_too_long: 'That slug length is too long.',
    unauthorized: 'Please log in to continue.',
    internal_error: 'Something went wrong. Please try again.',
  },
  redirect: {
    loading: 'Redirecting…',
  },
} as const

export default strings
