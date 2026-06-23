const strings = {
  app: {
    title: 'URL lengthener',
  },
  form: {
    url: {
      label: 'Long URL',
      placeholder: 'https://example.com/very/long/path',
    },
    customSlug: {
      label: 'Custom slug (optional)',
      placeholder: 'my-slug',
    },
    slugLength: {
      label: 'Slug length',
      help: 'How many characters to randomly generate. Ignored if you set a custom slug above.',
      tooShort: (minLength: number) =>
        `This is a URL lengthener, not a shortener — the slug can't be shorter than the ${minLength}-character URL you're lengthening.`,
    },
    submit: 'Lengthen',
  },
  result: {
    longUrl: 'Your long URL',
    copy: 'Copy',
    copied: 'Copied!',
  },
  messengerFit: {
    heading: 'Will it fit in a message?',
    totalLength: (n: number) => `Your lengthened URL will be ${n} characters long.`,
    fits: 'Fits in a single message',
    splits: 'Will be split across multiple messages',
    rejected: "Won't send — exceeds the limit",
    unaffected: 'Unaffected — platform replaces links with its own short link',
  },
  error: {
    invalid_url: 'Please enter a valid URL starting with http:// or https://',
    slug_conflict: 'That slug is already taken. Try another.',
    url_not_found: 'Long URL not found.',
    slug_length_too_short:
      "This is a URL lengthener, not a shortener — the slug can't be shorter than the URL you're lengthening.",
    slug_length_too_long: 'That slug length is too long.',
    internal_error: 'Something went wrong. Please try again.',
  },
  redirect: {
    loading: 'Redirecting…',
    notFound: 'This long URL does not exist.',
  },
} as const

export default strings
