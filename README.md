# Family Hub setup

About 15 minutes, on a computer. The iPad only comes in at step 4.

Google's screens change now and then, so a button may be worded slightly differently.

## 1. Set up the Google side

1. Go to https://script.google.com, signed in to the Google account that has your family calendar. Choose **New project** and name it Family Hub.
2. Delete what is in the editor, paste in everything from `Code.gs`, and save.
3. In **Project Settings** (the gear), check that the time zone is yours.
4. Back in the editor, pick **setup** in the toolbar and press **Run**. Google asks for permission to use your calendar. Because this is your own script, it warns that the app isn't verified: choose **Advanced**, then **Go to Family Hub**, then **Allow**.
5. The log at the bottom shows **Your family key**. Copy it.
6. Choose **Deploy > New deployment**, then the gear, then **Web app**. Set **Execute as** to **Me** and **Who has access** to **Anyone**. Press **Deploy** and copy the web app address, which ends in `/exec`.

"Anyone" lets the iPad reach the script without signing in. The script refuses any request without your family key.

## 2. Put the app on GitHub Pages

1. Make a new repository, for example `Family-Hub`, and upload `index.html`, `icon.png` and the `fonts` and `looks` folders.
2. In **Settings > Pages**, publish from the `main` branch.

Never put your family key or the connection link in the repository.

## 3. Connect

1. Open the GitHub Pages address and paste in the web app address and the family key.
2. Choose which calendars to show, then add your people.
3. In **Settings**, press **Copy connection link** and send it to the iPad.

## 4. The iPad

1. Open the connection link in **Safari**. Wait until your calendar appears.
2. Tap **Share > Add to Home Screen**. If it offers **Open as Web App**, leave that on.
3. Open Family Hub from the Home Screen.
4. For an always-on screen, set **Settings > Display & Brightness > Auto-Lock** to **Never** and keep it plugged in.
5. To keep small hands inside the app, turn on **Guided Access** under **Settings > Accessibility**.

Use the connection link for phones too.

## Good to know

- **Someone else's calendar:** they share it with your Google account from Google Calendar. It then appears in the app's Settings.
- **Who an event belongs to:** the people picked in the app, then a name in the title, then the calendar's owner, then Everyone.
- **Tasks and people** live in your script, not in Google Calendar or Google Tasks.
- **Updates:** the screen re-reads Google every 5 minutes.
- **Lost device or leaked link:** run **resetKey** in the script. Every device then needs the new key.
- **Reminders show on the screen.** They don't send an alert to your phone.

## School days

Edit a person and turn on **Goes to an Upper Grand elementary school**. Their column then shows the day number, or why there is no school. The week and month views show it too.

For something like library day, add a task, choose **School days**, pick the day number, and turn on **Also show it the day before**.

The dates come from the board's Elementary Cycle Day Calendar for 2026-27, which ends June 29, 2027. For the next year, add an entry to the `SCHOOL` list near the top of the script in `index.html`. The app doesn't know about snow days.

## Chores

- **Days of the week:** every week, or every 2, 3 or 4 weeks.
- **After it's done:** stays on the screen until someone does it, then comes back a set number of days later.
- **Taking turns:** pick two or more people. The turn changes each time the chore's week comes around, or each time an "After it's done" chore is ticked.

## Dinners and groceries

The **Food** tab holds both. Tap a day to plan a dinner: type anything, or pick from the Munro Family Recipes. Picking a recipe offers its ingredients for the grocery list, with common staples left unticked.

- The recipes are read from the `Family-Recipes` site next door, so new recipes there appear here too.
- Ticks made in a store with no signal are kept on that phone and sent when it's back online.
- **Prices** opens this week's Guelph flyers for that item on Flipp. It shows advertised deals, not every shelf price, and it isn't shown on very old iPads.
- Planned dinners are kept for 60 days.

Tap **We're out of…** for one-tap buttons such as milk and eggs. **Change these buttons** sets your own list.

**Start cooking** on a recipe shows one large step at a time, with timers for any times it mentions. The timers need Family Hub to stay open with the volume up.

## School mornings and stars

Both are set per person: **Settings > People > Edit**.

- **Leaves for school at:** on school days, a countdown and a packing checklist show from 75 minutes before. The checklist uses the coat and sweater levels, plus what you list under "Brings every day".
- **Earns a star for each chore:** choose a reward and how many stars it takes. Unticking a chore takes the star back.
- **Birthday:** month and day only, for the birthday banner.

## Who's on

Tap **Who's doing what?** or go to **Settings > Set up who's on**. Jobs such as dishes, bedtime, drop-off and pick-up can alternate by day, alternate by week, or be set for each weekday. Tap a job on the day screen to swap it for that day only. The normal pattern carries on the next day.

Ordinary chores can alternate too: pick two or more people, then set the turn to change **Every time**.

## Garbage carts

1. On a computer, open Google Calendar. Beside **Other calendars** press **+**, then **From URL**, and paste the City's calendar link. Don't put that link in this repository, because it's tied to your address.
2. In Family Hub, open **Settings**, tick the new calendar, set it to **Garbage carts** and save.

The carts show from 3 pm the day before until noon on the day, or until someone taps **They're out**.

## Holidays

The app hangs decorations for birthdays, holidays, the first and last day of school and the first snow. Turn holidays off under **Settings > Look > Decorate for holidays**.

## Weather and what to wear

Anyone with school days turned on gets a coat and sweater level at the top of their day. After 3 pm it shows tomorrow's. It goes by the coldest "feels like" between 8 am and 4 pm.

The levels are a starting point, not official advice. To make them warmer or cooler, change the first number in each row of `LAYERS` in `index.html`. To move the forecast and flyers to another town, change `PLACE`.

The forecast is from [Open-Meteo.com](https://open-meteo.com/), which is free for personal use.

## Updating

1. **App:** upload the new `index.html` to GitHub, replacing the old one. Upload the `fonts` and `looks` folders too if they changed.
2. **Script:** paste the new `Code.gs` over the old one and save. Then choose **Deploy > Manage deployments**, the pencil, **New version**, **Deploy**. This keeps the same address and key.

## Fitting the screen

On a tablet or computer, the whole hub stays on one screen. A busy day tightens its own column first, and scrolls inside that column only if it still doesn't fit. On an iPad, open it from the Home Screen icon: Safari's address bar takes up space. Phones scroll as usual.

## Looks

**Settings > Look** has nineteen. The first nine are Cosy Burrow, Hearthlight, Garden Door, Painted Dresser, Under the Hill, Hillside Garden, Silver Wood, Mountain Hall and Traveller's Map. The other ten match the looks in Home Hub, NutriLog, Daily Move and Tracker: Midnight Glass, Enchanted Forest, Storybook Dusk, Rose Garden, Meadow Burrow, Bookshop Café, Winter Court, Moonlit Lagoon, Lavender Fields and Autumn Court. The choice is remembered on that device only, so the iPad and each phone can differ.

- Scenes with a window or sky follow the time of day and the weather. The tree in Under the Hill changes with the seasons.
- Painted Dresser shows tonight's dinner on a plate. Traveller's Map puts the day's first four events along the road.
- Cosy Burrow is part of `index.html`. The others are in the `looks` folder and load when chosen.

The lettering is Macondo Swash Caps, Alegreya Sans, Almendra, Fondamento, Berkshire Swash, Marcellus, Metamorphous and IM Fell English, all under the SIL Open Font License (see `fonts`).
