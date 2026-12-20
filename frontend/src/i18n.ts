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
  result: {
    longUrl: 'Your long URL',
    copy: 'Copy',
    copied: 'Copied!',
  },
  auth: {
    loginTitle: 'Log in to lengthen this URL',
    registerTitle: 'Create an account to lengthen this URL',
    holdNotice: "Your URL is saved — finish logging in and we'll lengthen it right away.",
    email: { label: 'Email', placeholder: 'you@example.com' },
    password: { label: 'Password', placeholder: 'At least 8 characters' },
    loginSubmit: 'Log in',
    registerSubmit: 'Create account',
    switchToRegister: "Don't have an account? Sign up",
    switchToLogin: 'Already have an account? Log in',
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
    email_taken: 'That email is already registered. Try logging in instead.',
    invalid_email: 'Please enter a valid email address.',
    invalid_password: 'Password must be at least 8 characters.',
    invalid_credentials: 'Incorrect email or password.',
    unauthorized: 'Please log in to continue.',
    internal_error: 'Something went wrong. Please try again.',
  },
  redirect: {
    loading: 'Redirecting…',
    notFound: 'This long URL does not exist.',
  },
} as const

export default strings
