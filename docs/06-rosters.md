# Men's playing XIs

Selection snapshot on 30 December 2026. Each link identifies a national board or ICC squad announcement by opponent. Each JSON array in `public/teams` contains the eleven simulation players in batting order. Australia’s Melbourne Test lineup follows the announced XI. The other lineups are representative selections from the linked squads. They include a designated keeper and at least five bowling options. Players rested or injured on a specific tour may return for another series.

| Team | T20I | ODI | Test |
|---|---|---|---|
| Afghanistan | [Zimbabwe](https://www.icc-cricket.com/news/update-on-key-names-as-afghanistan-name-multi-format-squads) | [Tri-series](https://www.icc-cricket.com/news/update-on-key-names-as-afghanistan-name-multi-format-squads) | [Bangladesh and Zimbabwe](https://www.icc-cricket.com/news/update-on-key-names-as-afghanistan-name-multi-format-squads) |
| Australia | [England](https://www.cricket.com.au/news/4602323/) | [England](https://www.cricket.com.au/news/4602323/) | [New Zealand](https://www.cricket.com.au/news/4627966/pat-cummins-australia-xi-boxing-day-test-mcg-konstas-weatherald-renshaw-starc-injuries-melbourne-new-zealand-tom-latham) |
| Bangladesh | [South Africa](https://www.icc-cricket.com/news/bangladesh-name-t20i-squad-for-south-africa-t20i-tour) | [South Africa](https://www.icc-cricket.com/news/bangladesh-ring-in-changes-for-south-africa-odis) | [South Africa](https://www.icc-cricket.com/tournaments/world-test-championship/news/uncapped-batter-named-in-bangladesh-s-wtc27-squad-for-proteas) |
| England | [Australia](https://www.ecb.co.uk/news/4591096/england-men-announce-whiteball-squads-for-australia) | [Australia](https://www.ecb.co.uk/news/4591096/england-men-announce-whiteball-squads-for-australia) | [South Africa](https://www.ecb.co.uk/news/4618999/all-you-need-to-know-about-england-mens-test-tour-of-south-africa) |
| India | [Sri Lanka](https://www.bcci.tv/news/article/indias-squads-for-muthoot-fincorp-white-ball-series-against-sl-announced) | [Sri Lanka](https://www.bcci.tv/news/article/indias-squads-for-muthoot-fincorp-white-ball-series-against-sl-announced) | [New Zealand](https://www.bcci.tv/news/article/indias-odi-and-test-squads-for-new-zealand-tour-announced) |
| Ireland | [India](https://cricketireland.ie/news/new-opportunities/) | [Pakistan (January 2027 squad)](https://cricketireland.ie/news/squad-announced-3) | [New Zealand](https://cricketireland.ie/news/test-match-squads-named/) |
| New Zealand | [India](https://www.nzc.nz/blackcaps-unleash-pace-attack-milne-returns-ravindra-ruled-out/) | [India, first three ODIs](https://www.nzc.nz/allen-ferguson-seifert-make-odi-comeback-ravindra-returns/) | [Australia](https://www.nzc.nz/o-rourke-fisher-rae-complete-7-man-pace-attack-for-australia) |
| Sri Lanka | [India](https://www.icc-cricket.com/news/sri-lanka-name-white-ball-squads-for-india-tour?appview=true) | [India](https://www.icc-cricket.com/news/sri-lanka-name-white-ball-squads-for-india-tour?appview=true) | [Pakistan, injury update](https://www.icc-cricket.com/news/sri-lanka-lose-key-batter-to-injury-for-pakistan-tests) |
| West Indies | [India](https://www.icc-cricket.com/tournaments/icc-cricket-world-cup-2027/news/west-indies-unveil-odi-and-t20i-squads-for-india-tour) | [India](https://www.icc-cricket.com/tournaments/icc-cricket-world-cup-2027/news/west-indies-unveil-odi-and-t20i-squads-for-india-tour) | [Bangladesh](https://www.windiescricket.com/news/wickham-earns-maiden-test-call-up-as-west-indies-name-squad-to-finish-world-test-championship-cycle-in-bangladesh/) |
| Zimbabwe | [UAE](https://www.icc-cricket.com/news/zimbabwe-announce-white-ball-squads-for-uae-tour) | [India](https://www.icc-cricket.com/tournaments/icc-cricket-world-cup-2027/news/zimbabwe-name-squad-for-odi-series-in-india) | [Afghanistan](https://www.icc-cricket.com/news/bennett-to-lead-zimbabwe-in-afghanistan-test-series) |

The simulation uses the T20I lineup for T20. Ireland’s ODI squad was announced in December for the upcoming Pakistan tour. New Zealand’s first three ODIs and Sri Lanka’s revised Test squad avoid combining different availability windows.

## Provisional entries for the issue 027 baseline

The following describes the original comparison only. [Career-based ratings](07-ratings.md) now replace both the retained and provisional values.

The 179 returning player-format entries retain the numeric ratings in `58a5946`. Only the designated keeper has the WicketKeeper role, even when another keeper plays as a specialist batter. Names use consistent short forms such as Matt Renshaw and Andy McBrine.

For the 151 entries below, the format had no previous rating for that player. Each value comes from the median of the same role across the ten previous XIs in that format, with half points rounded up. New specialist batters and keepers have zero bowling values. Pace is the schema default for non-bowlers. These defaults are game inputs and do not estimate individual performance. See [player rating work](../issues/028-player-ratings.md).

| Team | T20 | ODI | Test |
|---|---|---|---|
| Afghanistan | Sediqullah Atal, Shahidullah Kamal, Ijaz Ahmadzai, Farid Ahmad Malik | Sediqullah Atal, AM Ghazanfar, Yamin Ahmadzai | Abdul Malik, Sediqullah Atal, Shahidullah Kamal, Ismat Alam, Zia Ur Rahman Akbar, Mohammad Saleem Safi, Yamin Ahmadzai |
| Australia | Jake Fraser-McGurk, Sam Harper, Mitch Owen, Nikhil Chaudhary, Jack Edwards, Xavier Bartlett, Nathan Ellis, Spencer Johnson | Mitchell Marsh, Cameron Green, Matt Renshaw, Alex Carey, Cooper Connolly, Jack Edwards, Xavier Bartlett, Spencer Johnson | Jake Weatherald, Jack Clayton, Cameron Green, Josh Inglis, Todd Murphy |
| Bangladesh | Tanzid Hasan, Shamim Hossain, Nasum Ahmed, Khaled Ahmed | Tanzid Hasan, Yasir Ali, Jaker Ali, Rishad Hossain | Tanzid Hasan, Mohammad Naim, Shoriful Islam |
| England | Aneurin Donald, Jacob Bethell, Tom Banton, Liam Dawson, Luke Wood | Ben Duckett, Tom Banton, Jamie Overton, Liam Dawson | Emilio Gay, Dan Lawrence, Liam Patterson-White, Jofra Archer, Josh Tongue, Ollie Robinson |
| India | Vaibhav Sooryavanshi, Ishan Kishan, Shreyas Iyer, Shivam Dube, Mohammed Siraj, Prince Yadav | Nitish Kumar Reddy, Arshdeep Singh | KL Rahul, Sai Sudharsan, Washington Sundar, Nitish Kumar Reddy |
| Ireland | Ross Adair, Tim Tector, Ben Calitz, Gavin Hoey, Matthew Humphreys, Liam McCarthy, Reuben Wilson | Stephen Doheny, Cade Carmichael, Gavin Hoey, Matthew Humphreys, Liam McCarthy | Stephen Doheny, Cade Carmichael, Matthew Humphreys, Liam McCarthy |
| New Zealand | Tim Seifert, Mark Chapman, Michael Bracewell, Matt Henry, Jacob Duffy | Michael Bracewell, Kyle Jamieson, Jacob Duffy | Henry Nicholls, Nathan Smith, Will O'Rourke |
| Sri Lanka | Lahiru Udara, Janith Liyanage, Dasun Shanaka, Chamindu Wickramasinghe, Dushmantha Chameera, Vijayakanth Viyaskanth | Pavan Rathnayake, Dushmantha Chameera | Lahiru Udara, Anjala Bandara, Milan Rathnayaka, Dilshan Madushanka |
| West Indies | Shai Hope, Jewel Andrew, Shimron Hetmyer, Roston Chase, Romario Shepherd, Matthew Forde, Shamar Joseph | John Campbell, Keacy Carty, Jewel Andrew, Justin Greaves, Matthew Forde, Jayden Seales | John Campbell, Brandon King, Roston Chase, Justin Greaves, Jomel Warrican |
| Zimbabwe | Ben Curran, Brad Evans, Newman Nyamhuri, Vincent Masekesa | Brian Bennett, Ben Curran, Brendan Taylor, Wessly Madhevere, Brad Evans, Wellington Masakadza, Newman Nyamhuri, Ernest Masuku | Ben Curran, Brian Bennett, Innocent Kaia, Brendan Taylor, Tafadzwa Tsiga, Brad Evans, Wellington Masakadza, Graeme Cremer, Newman Nyamhuri |
