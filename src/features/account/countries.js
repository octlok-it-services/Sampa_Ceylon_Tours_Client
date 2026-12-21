// Sampa Ceylon Tours tourist account — country list with dial codes.
const RAW = [
  ['Afghanistan', '+93'], ['Argentina', '+54'], ['Australia', '+61'], ['Austria', '+43'],
  ['Bahrain', '+973'], ['Bangladesh', '+880'], ['Belgium', '+32'], ['Brazil', '+55'],
  ['Canada', '+1'], ['Chile', '+56'], ['China', '+86'], ['Colombia', '+57'],
  ['Croatia', '+385'], ['Czech Republic', '+420'], ['Denmark', '+45'], ['Egypt', '+20'],
  ['Finland', '+358'], ['France', '+33'], ['Germany', '+49'], ['Greece', '+30'],
  ['Hong Kong', '+852'], ['Hungary', '+36'], ['Iceland', '+354'], ['India', '+91'],
  ['Indonesia', '+62'], ['Iran', '+98'], ['Iraq', '+964'], ['Ireland', '+353'],
  ['Israel', '+972'], ['Italy', '+39'], ['Japan', '+81'], ['Jordan', '+962'],
  ['Kazakhstan', '+7'], ['Kenya', '+254'], ['Kuwait', '+965'], ['Latvia', '+371'],
  ['Lebanon', '+961'], ['Lithuania', '+370'], ['Luxembourg', '+352'], ['Malaysia', '+60'],
  ['Maldives', '+960'], ['Mexico', '+52'], ['Morocco', '+212'], ['Myanmar', '+95'],
  ['Nepal', '+977'], ['Netherlands', '+31'], ['New Zealand', '+64'], ['Nigeria', '+234'],
  ['Norway', '+47'], ['Oman', '+968'], ['Pakistan', '+92'], ['Philippines', '+63'],
  ['Poland', '+48'], ['Portugal', '+351'], ['Qatar', '+974'], ['Romania', '+40'],
  ['Russia', '+7'], ['Saudi Arabia', '+966'], ['Singapore', '+65'], ['Slovakia', '+421'],
  ['Slovenia', '+386'], ['South Africa', '+27'], ['South Korea', '+82'], ['Spain', '+34'],
  ['Sri Lanka', '+94'], ['Sweden', '+46'], ['Switzerland', '+41'], ['Taiwan', '+886'],
  ['Thailand', '+66'], ['Turkey', '+90'], ['Ukraine', '+380'], ['United Arab Emirates', '+971'],
  ['United Kingdom', '+44'], ['United States', '+1'], ['Uzbekistan', '+998'], ['Vietnam', '+84'],
];

export const COUNTRIES = RAW.map(function (r) { return { name: r[0], dial: r[1] }; });

export function dialFor(countryName) {
  const c = COUNTRIES.find(function (x) { return x.name === countryName; });
  return c ? c.dial : '';
}
