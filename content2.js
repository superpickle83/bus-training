// Content for every module except p2-texting (kept in content.js). Loaded after content.js.
// Part 1 cards come from Dennis's four Google Slides decks (the decks stay the source); a
// `note` is a "Note for 2027" correction from the course plan. Part 2 checks trace to the
// draft video scripts (videos/<id>.script.json) and the build prompt's examples.
// Never put staff emails or phone numbers here other than the allowed camp contacts.
(function () {
  const C = window.TRAIN_CONTENT;
  const q = (id, text, options, correct, why, extra) => Object.assign({ id, text, options, correct, why }, extra || {});
  const o = (k, t, note) => (note ? { k, t, note } : { k, t });

  // ── Part 1 · Being a Bus Counselor ────────────────────
  C['p1-welcome'] = {
    cards: [
      { title: 'Welcome aboard', img: 'img/cards/lower-lot.webp', alt: 'Deerkill buses lined up in the lower parking lot', points: [
        ['500+ campers', ' ride almost 50 buses every day.'],
        ['You’re the first and last', ' counselor they see each day.'],
        ['Sometimes you’re the only counselor', ' parents meet.']] },
      { title: 'Safety rules', img: 'img/cards/safety-rules.svg', alt: 'A camper in a seatbelt and a young camper in a harness', points: [
        ['Seated', ' while the bus moves, and seatbelts on.'],
        ['Ages 3–4', ' (Flippers & Dolphins) ride in a harness. Help them buckle in.'],
        ['Keep it quiet', ' enough for the driver.'],
        ['Keeps being unsafe?', ' Fill out an Incident Report.']] },
      { title: 'Talking with parents', img: 'img/cards/talking-with-parents.svg', alt: 'Counselor waving to a parent and camper at the curb', points: [
        ['Get off the bus', ' at every stop.'],
        ['Smile,', ' and keep it short so the bus stays on time.'],
        ['Questions?', ' Send parents to camp.']],
        note: 'You text families from Bus Comms on your own phone. There are no camp cell phones, and families never see your number.' },
      { title: 'Reaching camp', img: 'img/cards/reaching-camp.svg', alt: 'Phone with Call and Text buttons', points: [
        ['Call the office:', ' 845-354-1466'],
        ['Text camp:', ' 845-418-3337 (text only, don’t call)'],
        ['In Bus Comms,', ' the Camp button does both.']] },
      { title: 'Going to be absent?', img: 'img/cards/going-to-be-absent.svg', alt: 'Step 1 the absence form; step 2 under 24 hours also call or text', points: [
        ['Every absence:', ' fill out the staff absence form.'],
        ['Under 24 hours away?', ' Also call or text camp (or email directors@deerkilldaycamp.com).'],
        ['A call or text never replaces the form.', '']],
        note: 'This replaces “If you will be absent, email directors@” in the slides.' },
      { title: 'Your bus team', img: 'img/cards/bus-team.svg', alt: 'Bus Captain, Bus Buddy and Driver', points: [
        ['Bus Captain:', ' the main counselor for the route.'],
        ['Bus Buddy:', ' helps the Captain, ready to step in.'],
        ['Driver:', ' a licensed pro who drives the route with you.']],
        note: 'Some buses also have a Co-Captain, an Assistant Captain, or a Sub for the day.' },
      { title: 'What bus counselors do', img: 'img/cards/counselor-jobs.svg', alt: 'Attendance, greeting parents, talking with camp, behavior, Bus Games, helping the driver', points: [
        ['Everyone on the bus', ' shares these jobs. The Captain leads.'],
        ['Attendance,', ' greeting parents and talking with camp.'],
        ['Behavior,', ' Bus Games and activities.'],
        ['Helping campers', ' on and off, and supporting the driver.']] },
      { title: 'The camp office team', img: 'img/cards/camp-office.svg', alt: 'Camp office open 7:00 AM to 6:30 PM', points: [
        ['Open 7:00 AM–6:30 PM', ' every camp day.'],
        ['Transportation:', ' Dennis (Head of Transportation) and Judy (Summer Transportation Coordinator).'],
        ['Todd', ' (Director), Lyndsey and Taylor (Summer Programming), Pam (Administrator).'],
        ['Downtown office:', ' Traci, Dara and Carina.']] },
      { title: 'Your daily schedule', img: 'img/cards/daily-schedule.svg', alt: 'Timeline of a camp day', points: [
        ['7:30–8:45', ' morning pickups (times depend on your route)'],
        ['8:50–9:30', ' arrive in the lower lot'],
        ['3:45–4:10', ' attendance, load and leave'],
        ['4:30 on', ' afternoon drop-offs']] },
    ],
    checks: [
      q('q1', 'It’s 6 AM and you wake up sick. What do you do?', [
        o('A', 'Just call camp.', 'Calling isn’t enough by itself. The absence form is always required too.'),
        o('B', 'Just fill out the absence form.', 'With less than 24 hours’ notice, the form alone isn’t enough. You must also call or text camp.'),
        o('C', 'Fill out the absence form AND call or text camp.'),
        o('D', 'Text your bus buddy to cover for you.', 'Your buddy can’t excuse you. Camp needs the form and a call or text.')],
        'C', 'Every absence needs the form. With less than 24 hours’ notice, you also call or text camp.'),
      q('q2', 'You’ll miss a day two weeks from now. What do you do?', [
        o('A', 'Fill out the staff absence form.'),
        o('B', 'Tell your bus buddy the morning of.', 'Camp needs to know through the form.'),
        o('C', 'Nothing until the week before.', 'Fill out the form as soon as you know.')],
        'A', 'For any absence, fill out the staff absence form. Two weeks out, the form is all you need.'),
      q('q3', 'A 3-year-old Flippers camper gets on your bus. Where do they sit?', [
        o('A', 'Anywhere, with a seatbelt.', 'Ages 3 and 4 need more than a seatbelt.'),
        o('B', 'In a safety harness, with your help.'),
        o('C', 'On a counselor’s lap.', 'Every camper sits in their own seat.')],
        'B', 'Flippers & Dolphins campers (ages 3 and 4) must sit in a safety harness, and they’ll need your help.'),
    ],
  };

  C['p1-travel'] = {
    cards: [
      { title: 'Shortest, safest ride', img: 'img/cards/shortest-safest-ride.svg', alt: 'A planned route with stops leading to camp', points: [
        ['Every route is planned', ' to be short and safe.'],
        ['Same problem keeps happening?', ' Traffic, construction? Tell Dennis so the route can change.']] },
      { title: 'Your route', img: 'img/cards/your-route.svg', alt: 'Morning and afternoon stop lists in different orders', points: [
        ['Before camp', ' you get your stop lists and directions.'],
        ['Morning and afternoon', ' orders can be different.'],
        ['Never change the order', ' without Dennis or the camp office.']] },
      { title: 'Sessions and who rides', img: 'img/cards/sessions.svg', alt: 'Eight weeks split into two sessions', points: [
        ['1st Session:', ' the first four weeks. 2nd Session: the last four.'],
        ['Some campers', ' ride all four weeks, others one or two.'],
        ['Paperless attendance', ' shows who should ride today.']] },
      { title: 'Reading your stop list', img: 'img/cards/reading-your-stop-list.svg', alt: 'A stop list with a pickup window, a Staff tag and weeks', points: [
        ['“Staff”', ' marks staff riders.'],
        ['Times are estimates.', ' Families get a 15-minute window.'],
        ['Enrolled weeks', ' are listed, and they can change.']] },
      { title: 'Behavior on the bus', img: 'img/cards/behavior-on-the-bus.svg', alt: 'Counselor setting rules, with an incident report', points: [
        ['Expect good behavior', ' and set your rules on day one.'],
        ['Handle problems early,', ' before they grow.'],
        ['Keeps happening?', ' Fill out an Incident Report.']] },
      { title: 'Keeping the ride fun', img: 'img/cards/keeping-the-ride-fun.svg', alt: 'Speaker, bingo card and puzzle piece', points: [
        ['Rides are often', ' around 45 minutes.'],
        ['Daily activity:', ' Mad Libs, Bingo, puzzles or origami.'],
        ['Bluetooth speaker', ' + the Deerkill Spotify playlist.']],
        note: 'Every bus also plays Bus Games in Bus Comms: a morning game Tuesday–Friday and an afternoon puzzle Tuesday–Thursday.' },
    ],
    checks: [
      q('q1', 'There’s construction on your route every morning. Can you switch the order of two stops?', [
        o('A', 'Yes, if it saves time.', 'Families and camp plan around your route order.'),
        o('B', 'Not on your own. Talk to Dennis or call the camp office first.'),
        o('C', 'Only in the afternoon.', 'The rule is the same morning and afternoon.')],
        'B', 'Never change the order of your route without talking to Dennis or calling the camp office.'),
      q('q2', 'Where do you see who should be on your bus today?', [
        o('A', 'Your route sheet.', 'The route sheet shows everyone for the whole session, not just today.'),
        o('B', 'Paperless attendance in CampInTouch.'),
        o('C', 'Ask the driver.', 'The driver follows the route. Attendance shows today’s riders.')],
        'B', 'Paperless attendance shows who should be on the bus each day.'),
      q('q3', 'A camper keeps being unsafe after several reminders. What do you do?', [
        o('A', 'Fill out an Incident Report.'),
        o('B', 'Ignore it and hope it stops.', 'Deal with issues before they grow.'),
        o('C', 'Move them to the front and say nothing to camp.', 'Camp needs to know so it can help solve it.')],
        'A', 'When a camper keeps being disrespectful or unsafe, fill out an Incident Report so camp can help.'),
    ],
  };

  C['p1-attendance'] = {
    cards: [
      { title: 'Attendance, twice a day', img: 'img/cards/attendance-twice-a-day.svg', alt: 'Attendance on your phone morning and afternoon', points: [
        ['Morning:', ' as campers board. Finish before you get to camp.'],
        ['Afternoon:', ' before loading, as campers arrive with their bags.']] },
      { title: 'Getting into attendance', img: 'img/cards/getting-into-attendance.svg', alt: 'The Attendance button in Bus Comms opens the attendance list', points: [
        ['It’s in CampInTouch.', ' Sign in with your application account.'],
        ['Add it to your home screen', ' so it’s one tap away.']],
        note: 'The Attendance button on the Bus Comms bottom bar opens CampInTouch for you.' },
      { title: 'Attendance codes', img: 'img/cards/attendance-codes.svg', alt: 'Morning: Present or Absent. Afternoon: Present, then Check Out', points: [
        ['Morning:', ' Present (on the bus) or Absent.'],
        ['Afternoon:', ' Present (got on at camp), then Check Out (dropped off).']],
        note: 'Corrected for 2027: the afternoon codes are Present and Check Out.' },
      { title: 'Verify Adult', img: 'img/cards/verify-adult.svg', alt: 'Pick the adult who is there, then Submit', points: [
        ['After Present (morning) or Check Out (afternoon),', ' pick the adult who’s there.'],
        ['Check the box,', ' then tap Submit.'],
        ['Only release campers to an Authorized Adult.', ' Someone not on the list? Call camp right away. The camper stays with you until camp confirms.']] },
      { title: 'Exceptions', img: 'img/cards/exceptions-screen.webp', shot: true, alt: 'CampInTouch Exceptions list (made-up names)', points: [
        ['Any change to a camper’s usual day.', ' Check it every morning and afternoon for your bus.']],
        key: [
          { icon: 'img/cards/icon-route.png', b: 'Different route today.', t: ' Usually drop-off or pick-up at camp. Rarely, another bus.' },
          { icon: 'img/cards/icon-absent.png', b: 'Absent today.', t: '' }] },
      { title: 'Two apps, one picture', img: 'img/cards/two-apps-one-picture.svg', alt: 'Bus Comms flags plus the attendance list', points: [
        ['Bus Comms flags', ' campers who are absent, dropped off by a parent, or picked up at camp.'],
        ['CampInTouch', ' has full attendance and Exceptions.'],
        ['Use both,', ' every run.']],
        note: 'Bus Comms flags are new since the slides were made.' },
    ],
    checks: [
      q('q1', 'When do you take morning attendance?', [
        o('A', 'As campers board, finishing before you get to camp.'),
        o('B', 'After you arrive at camp.', 'Morning attendance is finished before you arrive.'),
        o('C', 'Only when camp asks for it.', 'It’s every morning and every afternoon.')],
        'A', 'Take morning attendance as campers board, and finish it before you arrive at camp.'),
      q('q2', 'In the morning, a camper isn’t on the bus because their parent is driving them. Which code?', [
        o('A', 'Present.', 'Present means the camper is on the bus.'),
        o('B', 'Absent.'),
        o('C', 'Leave it blank.', 'Every camper gets a code.')],
        'B', 'In the morning, Absent means the camper isn’t on the bus, for any reason.'),
      q('q3', 'How often do you check the Exceptions list?', [
        o('A', 'Every morning and every afternoon.'),
        o('B', 'Only on Mondays.', 'Exceptions change every day.'),
        o('C', 'Only if a parent texts.', 'Families can’t text you back. The Exceptions list is how you see changes.')],
        'A', 'Check Exceptions every morning and every afternoon for campers on your bus.'),
    ],
    // Tap-the-screen practice on Deerkill's own CampInTouch screenshots. Every name and address in them is made up.
    practice: [
      { type: 'tap', id: 't1', title: 'Open attendance', img: 'practice/cit/home.jpg', alt: 'CampInTouch home screen',
        prompt: 'You’re signed in to CampInTouch. Open attendance.', target: [5.1, 82.8, 89.9, 8.1], label: 'Attendance',
        miss: 'That’s not it.', why: 'Attendance is right on the CampInTouch home screen.' },
      { type: 'scenario', id: 't2', title: 'Pick the checkpoint', img: 'practice/cit/checkpoint.jpg', alt: 'Attendance with the Checkpoint menu',
        text: 'It’s 7:40 AM and your morning run is about to start. Which checkpoint do you pick?',
        options: [o('A', 'AM-Arrival'), o('B', 'PM-Drop Off', 'That’s the afternoon run.'), o('C', 'Leave it on Select.', 'Pick a checkpoint first, or no lists appear.')],
        correct: 'A', why: 'Mornings are AM-Arrival. Afternoons are PM-Drop Off.' },
      { type: 'tap', id: 't3', title: 'Find your bus', img: 'practice/cit/am-lists.jpg', alt: 'AM-Arrival with Groups, Buses and Exceptions',
        prompt: 'Open the list of buses.', target: [5.1, 77.8, 89.9, 6.7], label: 'Buses',
        miss: 'Not that one.', why: 'Buses lists every bus. Groups is by camp group, and Exceptions is today’s changes.' },
      { type: 'tap', id: 't4', title: 'Open your bus', img: 'practice/cit/buses.jpg', alt: 'List of bus numbers',
        prompt: 'You ride Bus 21. Open it.', target: [5.1, 70.7, 89.9, 6.6], label: 'Bus 21',
        miss: 'That’s a different bus.', why: 'Buses are listed by number. Yours opens your riders, stop by stop.' },
      { type: 'tap', id: 't5', title: 'A camper gets on', img: 'practice/cit/bus-list.jpg', alt: 'Bus list grouped by stop',
        prompt: 'Zoe Okafor just got on the bus. Open the menu next to her name.', target: [74.6, 51.0, 19.5, 7.0], label: 'Zoe Okafor’s menu',
        miss: 'Look for the ··· on Zoe’s row.', why: 'The ··· next to each camper opens the attendance choices.' },
      { type: 'tap', id: 't6', title: 'Mark Present', img: 'practice/cit/menu-am.jpg', alt: 'Absent, Present and Clear choices',
        prompt: 'Mark Zoe present.', target: [62.8, 50.6, 15.7, 7.4], label: 'Present',
        miss: 'Zoe is on the bus.', why: 'Present means she’s on the bus. Clear undoes a mistake.' },
      { type: 'tap', id: 't7', title: 'Verify the adult', img: 'practice/cit/verify.jpg', alt: 'Verify Adult list',
        prompt: 'Zoe’s grandmother, Ruth Adams, brought her to the stop. Choose her.', target: [5.1, 81.7, 89.9, 7.0], label: 'Ruth Adams',
        miss: 'Find the adult who is actually there.', why: 'Choose the adult who is there, check the box, then tap Submit.' },
      { type: 'tap', id: 't8', title: 'Staff or camper?', img: 'practice/cit/bus-list.jpg', alt: 'Bus list grouped by stop',
        prompt: 'One rider on this list is staff, not a camper. Tap them.', target: [5.1, 31.3, 89.9, 5.3], label: 'Sam Rivera, Staff',
        miss: 'That’s a camper.', why: 'Staff riders have a gray Staff tag next to their name.' },
      { type: 'tap', id: 't9', title: 'First stop', img: 'practice/cit/bus-list.jpg', alt: 'Bus list grouped by stop',
        prompt: 'When is your first pickup? Tap its time.', target: [59.4, 20.6, 35.6, 3.0], label: 'First stop time',
        miss: 'Stops are listed in order, earliest first.', why: 'The first stop is at the top. Its time window is on the right.' },
      { type: 'tap', id: 't10', title: 'Afternoon drop-off', img: 'practice/cit/menu-pm.jpg', alt: 'PM-Drop Off with Present, Check Out and Clear',
        prompt: 'Afternoon: you just dropped Zoe off with her mom. Tap what you mark.', target: [58.5, 46.7, 19.9, 7.2], label: 'Check Out',
        miss: 'She’s off the bus now.', why: 'Check Out means you dropped the camper off.' },
      { type: 'scenario', id: 't11', title: 'Loading at camp', img: 'practice/cit/pm-lists.jpg', alt: 'PM-Drop Off checkpoint',
        text: 'End of the day at camp. Zoe gets on your bus. What do you mark?',
        options: [o('A', 'Present'), o('B', 'Check Out', 'Check Out is for when you drop her off.'), o('C', 'Nothing until drop-off.', 'Mark her when she gets on, too.')],
        correct: 'A', why: 'Afternoon Present means the camper got on your bus at camp.' },
      { type: 'tap', id: 't13', title: 'Check Exceptions', img: 'practice/cit/exceptions.jpg', alt: 'Exceptions list with four campers',
        prompt: 'You ride Bus 21. Which camper on Exceptions rides your bus? Tap them.', target: [5.9, 67.6, 88.2, 13.2], label: 'Ava Chen, Bus 21',
        miss: 'Look at the number before the group name. That’s the bus.', why: 'Ava Chen is on Bus 21, and the note icon means she’s absent today.' },
      { type: 'scenario', id: 't14', title: 'Read the icon', img: 'practice/cit/exceptions.jpg', alt: 'Exceptions list with four campers',
        text: 'Maya Torres has the arrows icon and “Drop-Off at Camp.” What does that mean?',
        options: [o('A', 'She’s taking a different route today. A parent is dropping her off at camp.'),
          o('B', 'She’s absent today.', 'Absent campers have the note icon.'),
          o('C', 'She switched to a new bus for the summer.', 'Exceptions are for today only.')],
        correct: 'A', why: 'The arrows icon means a different route today, usually a drop-off or pick-up at camp.' },
      { type: 'order', id: 't12', title: 'Morning attendance, start to finish', prompt: 'Tap the steps in order.',
        steps: ['Open Attendance', 'Pick AM-Arrival', 'Buses → your bus', 'Tap ··· next to the camper', 'Tap Present', 'Choose the adult who’s there, check the box, Submit'] },
    ],
  };

  C['p1-arrivals'] = {
    cards: [
      { title: 'The shape of the day', img: 'img/cards/shape-of-the-day.svg', alt: 'Buses arrive 8:50–9:30 and leave around 4:00', points: [
        ['Morning:', ' arrive at camp about 8:50–9:30.'],
        ['Afternoon:', ' bathroom first, load when told, leave about 4:00.']] },
      { title: 'Morning arrival at camp', img: 'img/cards/happiness-hill.webp', alt: 'The path up Happiness Hill from the lower lot', ordered: true, points: [
        ['Finish', ' attendance.'],
        ['Wait', ' for Dennis’s All-Clear.'],
        ['Announce:', ' grab your stuff.'],
        ['Help', ' campers off and up Happiness Hill.'],
        ['Walk the whole bus', ' and check every seat for campers or bags left behind.'],
        ['Hand', ' Dennis any Incident Reports.']] },
      { title: 'Afternoon meeting spots', img: [
          { src: 'img/cards/meet-center-court.webp', alt: 'Center Court: Bergen, Montclair, Orange, Rockland and Westchester buses' },
          { src: 'img/cards/meet-dining-hall.webp', alt: 'Dining Hall: Hoboken, Weehawken and Jersey City buses' }],
        points: [], caption: 'The Dining Hall is also called the Dining Room.' },
      { title: 'More meeting spots', img: [
          { src: 'img/cards/meet-picnic-grove.webp', alt: 'Picnic Grove: NYC buses' },
          { src: 'img/cards/meet-playdeck.webp', alt: 'Playdeck: staff kids and parent pick-ups' }],
        points: [], caption: 'Find your spot, then wait for the signal to load.' },
      { title: 'Leaving camp, step by step', img: 'img/cards/leaving-camp.svg', alt: 'Bathroom, attendance, tell camp, wait, load, attendance again', ordered: true, points: [
        ['Bathroom', ' check for everyone.'],
        ['Attendance', ' + Exceptions. Missing someone not on Exceptions? Tell Camp Leadership.'],
        ['Tell camp', ' you have everyone.'],
        ['Wait', ' for the signal.'],
        ['Load', ' the bus.'],
        ['Attendance again', ' on the bus.']],
        note: 'Telling camp you have everyone is not the All Done button. All Done is only after your last drop-off.' },
      { title: 'Dropping off at home', img: 'img/cards/dropping-off-at-home.svg', alt: 'Counselor checks ID before releasing a camper at the door', points: [
        ['Authorized adult only.', ' Check ID until you know who’s who.'],
        ['Self Release, Empty Home, With Doorman:', ' watch them get inside.'],
        ['No one outside?', ' Walk to the door, knock, be patient.']] },
      { title: 'No one there?', img: 'img/cards/no-one-home.svg', alt: 'Check if you are early, then call camp', points: [
        ['Check the time.', ' Are you early for the window?'],
        ['Still no one?', ' Call camp before the next stop.'],
        ['Adult not on the list, or no ID?', ' Call camp right away. Keep the camper with you until camp confirms.']] },
      { title: 'Central stops (Hoboken area)', img: 'img/cards/central-stops.svg', alt: 'A central stop with adults waiting', points: [
        ['Same rules:', ' authorized adult, check ID.'],
        ['Self Release', ' campers may walk home alone.'],
        ['No one there?', ' Text the family in Bus Comms or call camp. Call camp before you leave.']],
        note: 'This replaces “use the camp phone to text their parents.” Every bus uses Bus Comms.' },
      { title: 'Authorized Grown Ups', img: 'img/cards/authorized-grown-ups.svg', alt: 'Authorized Grown Ups list and an ID card', points: [
        ['Tap a camper’s name', ' in CampInTouch to see the list.'],
        ['It can change,', ' so check every time. Self Release, Empty Home and With Doorman show here.'],
        ['Check ID for everyone,', ' even parents, until you’re sure.']] },
      { title: 'Never tap a parent’s number', img: 'img/cards/dont-tap-numbers.svg', alt: 'Do not tap a number in CampInTouch; text in Bus Comms', points: [
        ['It calls from your own phone', ' and shows the family your number.'],
        ['Text families in Bus Comms', ' instead.'],
        ['Bus Comms texts parents and guardians only,', ' not babysitters, neighbors or other relatives on the list.']] },
      { title: 'Last drop-off done?', img: 'img/cards/all-done.svg', alt: 'Tap All Done in Bus Comms after the last drop-off', points: [
        ['Off the bus and last camper dropped off?', ' Tap All Done in Bus Comms. More in Part 2.']] },
    ],
    checks: [
      q('q1', 'Your bus pulls into the lower lot in the morning. When do campers get off?', [
        o('A', 'Right away, to save time.', 'Wait for the signal first.'),
        o('B', 'After you get the All-Clear signal from Dennis.'),
        o('C', 'When the next bus arrives.', 'The All-Clear signal is what you wait for.')],
        'B', 'Don’t unload until you get the All-Clear signal from Dennis.'),
      q('q2', 'At a drop-off, the adult waiting isn’t on the Authorized Grown Ups list. What do you do?', [
        o('A', 'Release the camper if they seem to know each other.', 'Only authorized adults can take a camper.'),
        o('B', 'Keep the camper with you and call camp right away.'),
        o('C', 'Drop the camper at the next stop.', 'Call camp right away instead.')],
        'B', 'If the adult isn’t on the list or has no ID, keep the camper and call camp immediately.'),
      q('q3', 'No one is home at a drop-off and the camper has no Self Release. What do you do?', [
        o('A', 'Check you’re not early for the window, and call camp before moving on.'),
        o('B', 'Leave the camper on the porch.', 'Without Self Release, you must see an authorized adult.'),
        o('C', 'Keep driving and try at the end of the route without telling camp.', 'Call camp before moving to the next stop.')],
        'A', 'Check the drop-off window first, then call camp before you move on to the next house.'),
    ],
    practice: [
      { type: 'match', id: 'meet', title: 'Afternoon meeting spots', prompt: 'Where do these buses meet in the afternoon?',
        choices: ['Center Court', 'Dining Hall', 'Picnic Grove', 'Playdeck'],
        items: [
          { label: 'Bergen, Montclair, Orange, Rockland & Westchester buses', answer: 'Center Court' },
          { label: 'Hoboken, Jersey City & Weehawken buses', answer: 'Dining Hall' },
          { label: 'NYC buses', answer: 'Picnic Grove' },
          { label: 'Staff kids & parent pickups', answer: 'Playdeck' }] },
      { type: 'order', id: 'am', title: 'Morning arrival', prompt: 'Tap the morning arrival steps in order.',
        steps: ['Finish morning attendance', 'Wait for the All-Clear from Dennis', 'Announce: gather your belongings',
          'Help campers off toward Happiness Hill', 'Check every seat for campers and bags', 'Hand Dennis any Incident Reports'] },
      { type: 'order', id: 'pm', title: 'Leaving camp', prompt: 'Tap the afternoon steps in order.',
        steps: ['Bathroom check', 'Attendance + Exceptions', 'Tell camp you have everyone', 'Wait for the signal',
          'Load the bus', 'Attendance once more on the bus'] },
      { type: 'scenario', id: 's1', title: 'Drop-off 1', text: 'You pull up to a home. No adult is outside, and the camper doesn’t have Self Release.',
        options: [o('A', 'Walk the camper to the door, knock, and be patient.'),
          o('B', 'Let the camper walk up alone.', 'Without Self Release, you must see a parent or authorized adult.'),
          o('C', 'Skip this stop and come back later.', 'Walk them to the door first.')],
        correct: 'A', why: 'Bring the camper to the door, knock, and wait for an authorized adult.' },
      { type: 'scenario', id: 's2', title: 'Drop-off 2', text: 'At a central stop, no one is there to meet a camper who isn’t allowed to Self Release.',
        options: [o('A', 'Let them walk home.', 'They aren’t allowed to Self Release.'),
          o('B', 'Keep the camper with you and text the family through Bus Comms, or call camp.'),
          o('C', 'Call the parent from your own phone.', 'Use Bus Comms or call camp so your number stays private.')],
        correct: 'B', why: 'Keep the camper, text the family through Bus Comms or call camp, and call camp before heading home if you can’t drop them off.' },
      { type: 'scenario', id: 's3', title: 'Drop-off 3', text: 'Your last camper just went inside, and you’re off the bus.',
        options: [o('A', 'Tap All Done in Bus Comms.'),
          o('B', 'Text camp “we’re done.”', 'All Done tells dispatch with one tap.'),
          o('C', 'Nothing. The day is over.', 'Dispatch is waiting for your All Done.')],
        correct: 'A', why: 'After the last drop-off, tap All Done so dispatch knows your route is finished.' },
    ],
  };

  // ── Part 2 · Using Bus Comms ──────────────────────────
  C['p2-login'] = { video: 'videos/p2-login', checks: [
    q('q1', 'Your phone number ends in 4321 and you’re on Bus 7. What’s your PIN?', [
      o('A', '43217', 'Your bus number always has two digits: 07.'),
      o('B', '432107'),
      o('C', '074321', 'Your phone digits come first, then the bus number.')],
      'B', 'Your PIN is the last four digits of your phone, then your two-digit bus number: 4321 + 07.'),
    q('q2', 'When you text a family through Bus Comms, what number do they see?', [
      o('A', 'Your cell number.', 'Bus Comms keeps your number private.'),
      o('B', 'Camp’s transportation line.'),
      o('C', 'No number at all.', 'They see camp’s line.')],
      'B', 'Families see camp’s transportation line, never your personal number.'),
    q('q3', 'Your iPhone isn’t getting notifications from Bus Comms. What fixes it?', [
      o('A', 'Add Bus Comms to your home screen and tap Allow for notifications.'),
      o('B', 'Log out every morning.', 'You stay signed in for up to 90 days.'),
      o('C', 'Turn on Airplane Mode.', 'That blocks everything.')],
      'A', 'On an iPhone, Bus Comms must be on your home screen with notifications allowed.'),
  ], practice: [
    { type: 'app', id: 'a-login', title: 'Sign in to your bus', setup: { session: false, clock: '2027-07-07T07:45:00' },
      prompt: 'You’re on Bus 21. Your cell number ends in 1234. Sign in.',
      hint: 'Your PIN is the last 4 digits of your cell, then your 2-digit bus number: 1234 + 21.',
      goal: [{ event: 'login', ok: true }], why: 'You’re in. Your PIN is always your last 4 + your 2-digit bus number.' },
  ] };

  C['p2-screen'] = { video: 'videos/p2-screen', checks: [
    q('q1', 'Where does camp send absences and changes for your bus?', [
      o('A', 'The Office thread.', 'Office is for messages from camp. Attendance has its own thread.'),
      o('B', 'The pinned Attendance thread at the top.'),
      o('C', 'A text to your personal phone.', 'It comes into Bus Comms first.')],
      'B', 'Absences and changes go to the Attendance thread, always pinned at the top.'),
    q('q2', 'A camper shows up under Absent Today in Bus Comms. What else do you check before your run?', [
      o('A', 'Nothing else.', 'Always check CampInTouch too.'),
      o('B', 'CampInTouch attendance, including Exceptions.'),
      o('C', 'Call the family to confirm.', 'Camp already has it. Check CampInTouch.')],
      'B', 'Use Bus Comms and CampInTouch together, including the Exceptions list.'),
    q('q3', 'Where’s the quickest way to call or text camp in Bus Comms?', [
      o('A', 'The Camp button on the bottom bar.'),
      o('B', 'Broadcast.', 'Broadcast texts the families on your bus.'),
      o('C', 'Attendance.', 'That opens CampInTouch.')],
      'A', 'Tap Camp on the bottom bar to call the office or text camp.'),
  ] };

  C['p2-broadcast'] = { video: 'videos/p2-broadcast', checks: [
    q('q1', 'Your bus is running about 15 minutes late. What’s the best way to tell families?', [
      o('A', 'Text each family one by one.', 'That takes too long. One broadcast reaches them all.'),
      o('B', 'Send a broadcast.'),
      o('C', 'Wait until you get there.', 'Families appreciate a heads-up.')],
      'B', 'When everyone needs the same update, send one broadcast.'),
    q('q2', 'Who gets a broadcast?', [
      o('A', 'Every family on your route sheet.', 'Families of campers absent today are skipped.'),
      o('B', 'Families riding today’s bus.'),
      o('C', 'Camp staff only.', 'Broadcasts go to families.')],
      'B', 'A broadcast goes only to families riding today’s bus.'),
    q('q3', 'Which message belongs in a broadcast?', [
      o('A', '“Sam forgot his lunch today.”', 'That’s about one camper. Text that family in their own thread.'),
      o('B', '“We’re about 10 minutes behind. Everyone’s safe!”'),
      o('C', 'A note about a camper’s behavior.', 'Never share one camper’s news with other families.')],
      'B', 'Broadcasts are for news that’s the same for everyone. Never include anything private about one camper.'),
  ], practice: [
    { type: 'app', id: 'a-broadcast', title: 'Message the whole bus', setup: { clock: '2027-07-07T07:45:00' },
      prompt: 'Traffic on Route 17. Let every family on Bus 21 know you’re running about 15 minutes late.',
      hint: 'Tap 📣 Broadcast in the bottom bar, type your message, then Send to All.',
      goal: [{ event: 'broadcast' }], why: 'One broadcast reached all 8 families. Use it for news that affects the whole bus.' },
  ] };

  C['p2-alerts'] = { video: 'videos/p2-alerts', checks: [
    q('q1', 'It’s 7:15 and a notification says “Bus 24 — AM Absences.” What do you do?', [
      o('A', 'Open the Attendance thread within 3 minutes.'),
      o('B', 'Read it when you get to camp.', 'Someone on your bus needs to open it within 3 minutes.'),
      o('C', 'Swipe it away.', 'Open it. That’s how camp knows your bus saw it.')],
      'A', 'Someone on your bus opens the Attendance thread within 3 minutes.'),
    q('q2', 'What happens if no one on your bus opens it within 3 minutes?', [
      o('A', 'Nothing.', 'Camp follows up.'),
      o('B', 'Camp texts every counselor on your bus.'),
      o('C', 'Bus Comms logs you out.', 'It doesn’t. Camp sends texts to make sure it’s seen.')],
      'B', 'If nobody opens it in time, camp texts every counselor on your bus.'),
    q('q3', 'You opened the alert. What’s next?', [
      o('A', 'Check the highlighted names and match them with CampInTouch.'),
      o('B', 'Text each family to confirm.', 'Camp already has the change.'),
      o('C', 'Nothing else.', 'Check the names so you know who to expect at each stop.')],
      'A', 'Check the highlighted names so you know who to expect, and match them with CampInTouch.'),
  ], practice: [
    { type: 'app', id: 'a-alert', title: 'Answer an attendance alert', timer: 180,
      setup: { clock: '2027-07-07T15:31:00', seed: [{ thread: 'attendance', time: '3:30 PM', body: 'Attendance check: Zoe Okafor is marked absent today. Please confirm she is not on your bus.' }] },
      prompt: 'An attendance alert just came in. Open it before the 3 minutes run out.',
      hint: 'The 📋 Attendance thread is pinned at the top of your contact list. Tap it.',
      goal: [{ event: 'open', attendance: true }], why: 'Opened in time. Opening the alert within 3 minutes stops the reminder text to your bus staff.' },
  ] };

  C['p2-gps'] = { video: 'videos/p2-gps', checks: [
    q('q1', 'You get a notification: “Location Requested.” What do you do?', [
      o('A', 'Tap it so your phone shares your location.'),
      o('B', 'Ignore it because your bus has a tracker.', 'Camp asked, so tap it.'),
      o('C', 'Call camp and read them the street name.', 'Tapping the notification is faster and exact.')],
      'A', 'Tap Location Requested and your phone shares your spot with camp.'),
    q('q2', 'Your bus doesn’t have a tracker, and you want camp to see where you are. What do you do?', [
      o('A', 'Tap Share My Location on your bus screen in Bus Comms.'),
      o('B', 'Open a separate location app.', 'There’s no separate app. Everything is in Bus Comms.'),
      o('C', 'Text camp your address.', 'Share My Location sends your exact spot.')],
      'A', 'Tap Share My Location in Bus Comms and camp sees your spot right away.'),
    q('q3', 'Nobody on your bus answers a location request within 3 minutes. What happens?', [
      o('A', 'Nothing.', 'Camp follows up.'),
      o('B', 'Camp follows up with a text to your bus’s counselors.'),
      o('C', 'Bus Comms logs you out.', 'It doesn’t. Camp texts your bus’s counselors.')],
      'B', 'If a location request goes unanswered for 3 minutes, camp texts your bus’s counselors.'),
  ], practice: [
    { type: 'app', id: 'a-locate', title: 'Dispatch needs your location', locationRequest: true, setup: { clock: '2027-07-07T08:10:00' },
      prompt: 'Dispatch can’t see your bus on the map. Answer the location request.',
      hint: 'Tap the dark “Location Requested” notification above the app.',
      goal: [{ event: 'gps' }], why: 'Your location went to dispatch. Answer these right away so camp can find your bus.' },
    { type: 'app', id: 'a-gps-share', title: 'Share My Location for the whole run', setup: { app: 'gps', bus: '24', session: false, clock: '2027-07-07T07:40:00' },
      prompt: 'Bus 24 has no GPS tracker, so your phone shares the location. Sign in to Share My Location (your cell ends in 1234), start sharing, then end the session when you get to camp.',
      hint: 'Your GPS PIN is the last 4 of your cell + your bus: 1234 + 24. Tap Start Sharing — 90 Min. When you arrive, tap End Session.',
      goal: [{ event: 'login', ok: true, say: 'You’re in. Now start sharing.' }, { event: 'gps', app: 'gps', manual: false, say: 'You’re sharing! Pretend you just pulled into camp: end the session.', miss: 'That was Share Now (one spot, one time). For the whole run, tap Start Sharing — 90 Min.' }, { event: 'gps:end' }],
      why: 'Start Sharing sends your spot every 3 minutes for 90 minutes. End it when the run is over.' },
    { type: 'app', id: 'a-gps-now', title: 'Share your exact spot', setup: { app: 'gps', bus: '24', clock: '2027-07-07T16:20:00' },
      prompt: 'Your bus broke down on the way home. Dispatch needs your exact spot right now. Use Share Now, move the pin to where the bus is, and send it.',
      hint: 'Tap Share Now. On the map, drag the purple pin (or tap where the bus is), then tap Send This Location.',
      goal: [{ event: 'gps', manual: true }], why: 'Dispatch has your exact spot. Use Share Now any time camp needs to find you fast.' },
  ] };

  C['p2-games'] = { video: 'videos/p2-games', checks: [
    q('q1', 'When do the morning Bus Games go live?', [
      o('A', 'Monday through Friday at 8:00.', 'There are no games on Mondays.'),
      o('B', 'Tuesday through Friday at 8:30.'),
      o('C', 'Whenever you want to play.', 'Every bus starts at the same time.')],
      'B', 'Morning games go live Tuesday through Friday at 8:30.'),
    q('q2', 'Who holds the phone during Bus Games?', [
      o('A', 'The campers pass it around.', 'You hold the phone.'),
      o('B', 'You do. Campers shout their answers.'),
      o('C', 'The driver.', 'The driver drives.')],
      'B', 'You hold the phone, read the questions out loud, and tap your bus’s answer.'),
    q('q3', 'When can you see Today’s Answers?', [
      o('A', 'Before you play.', 'Answers unlock after you submit.'),
      o('B', 'After your bus submits.'),
      o('C', 'Only on Fridays.', 'They unlock every game day, after you submit.')],
      'B', 'Today’s Answers unlock after your bus submits.'),
  ], practice: [
    { type: 'app', id: 'a-games', title: 'Play today’s Bus Games', setup: { clock: '2027-07-07T08:40:00' },
      prompt: 'It’s 8:40 on Wednesday and Bus Games are live. Play the round, then check Today’s Answers.',
      hint: 'Tap the “Bus Games are LIVE” bar (or 🎮 Bus Games in the bottom bar). Read each question out loud, pick your bus’s answer, Submit. Then tap 📋 Today’s Answers.',
      goal: [{ event: 'games:submit', say: 'Submitted! Now open 📋 Today’s Answers.' }, { event: 'games:answers', available: true }],
      why: 'You played and checked the answers. Answers unlock only after your bus submits.' },
  ] };

  C['p2-alldone'] = { video: 'videos/p2-alldone', checks: [
    q('q1', 'It’s 4:50. You’re off the bus and your last camper just went inside. What do you do?', [
      o('A', 'Tap All Done.'),
      o('B', 'Text camp “we’re done.”', 'All Done tells dispatch with one tap.'),
      o('C', 'Tell the driver.', 'Dispatch needs your All Done.')],
      'A', 'After the last drop-off, tap All Done so dispatch knows your route is finished.'),
    q('q2', 'At camp, before loading, you have everyone. Do you tap All Done?', [
      o('A', 'Yes.', 'All Done is only for after your last drop-off.'),
      o('B', 'No. Tell camp you have everyone.'),
      o('C', 'Yes, and tell camp too.', 'All Done waits until the last camper is dropped off.')],
      'B', 'Telling camp you have everyone happens at camp. All Done is only after the last drop-off.'),
    q('q3', 'You tapped All Done, but two campers are still on the bus. Now what?', [
      o('A', 'Tap it again to undo.', 'There’s no undo.'),
      o('B', 'Text camp right away.'),
      o('C', 'Do nothing.', 'Dispatch thinks your route is finished. Tell them.')],
      'B', 'There’s no undo, so text camp right away and let them know your bus isn’t finished.'),
  ], practice: [
    { type: 'app', id: 'a-alldone', title: 'Tap All Done', setup: { clock: '2027-07-07T16:45:00' },
      prompt: 'It’s 4:45. You’re off the bus and your last camper just went inside. Tell dispatch.',
      hint: 'In the afternoon, the green ✅ All Done button is near the top, above your contact list (tap Show actions if it’s hidden). Tap it, then OK.',
      goal: [{ event: 'alldone', ok: true }], why: 'Dispatch now sees Bus 21 is finished. One tap per bus is all it takes.' },
  ] };

  C['p2-whatif'] = { video: 'videos/p2-whatif', checks: [
    q('q1', 'A camper is throwing up on the afternoon run. What does What if..? tell you to do?', [
      o('A', 'Keep them comfortable and call or text camp right away.'),
      o('B', 'Give them medicine.', 'Counselors never give medicine.'),
      o('C', 'Wait and tell camp tomorrow.', 'In the afternoon, reach camp right away.')],
      'A', 'In the afternoon, call or text camp right away. Counselors never give medicine.'),
    q('q2', 'You’re not sure if something is life-threatening. What do you do?', [
      o('A', 'Keep everyone safe and call camp. Call 911 first only if you believe a life is at risk.'),
      o('B', 'Always call 911 first.', '911 comes first only if you believe a life is at risk.'),
      o('C', 'Post in the staff group chat.', 'Call camp.')],
      'A', 'Keep everyone safe, then call camp. If you believe a life is at risk, call 911 first.'),
    q('q3', 'There’s no signal on your route. Will What if..? work?', [
      o('A', 'Yes, if it loaded on your phone earlier with signal.'),
      o('B', 'No, it needs signal.', 'It works offline once it has loaded.'),
      o('C', 'Only during bus runs.', 'It works any time once loaded.')],
      'A', 'It works without signal once it has loaded, so open it with signal before your run.'),
  ], practice: [
    { type: 'app', id: 'a-whatif', title: 'A camper threw up', setup: { clock: '2027-07-07T08:10:00' },
      prompt: 'On the morning run, a camper throws up. Find what to do in What if..?, then reach Call camp.',
      hint: 'Tap the gold “? What if..?” button, then search “throw up” or look under Something’s wrong. Call camp is on the card.',
      goal: [{ event: 'whatif:open', id: 'sick-throwup', say: 'Good. Now find Call camp on the card.' }, { event: 'link', href: 'tel:+1845' }],
      why: 'You found the card and reached Call camp. In a real emergency, keep everyone safe first, then call.' },
  ] };

  C['p2-help'] = { video: 'videos/p2-help', checks: [
    q('q1', 'It’s 6 AM and you wake up sick. What do you do?', [
      o('A', 'Just call camp.', 'The absence form is always required too.'),
      o('B', 'Just fill out the absence form.', 'Under 24 hours, you must also call or text camp.'),
      o('C', 'Fill out the absence form AND call or text camp.'),
      o('D', 'Text your bus buddy to cover.', 'Camp needs the form and a call or text.')],
      'C', 'Every absence needs the form. With less than 24 hours’ notice, also call or text camp.'),
    q('q2', 'A parent replies to your text. What happens?', [
      o('A', 'You see their reply in the thread.', 'Replies aren’t received.'),
      o('B', 'They get an automatic reply asking them to call camp.'),
      o('C', 'It goes to your personal phone.', 'Your number is never shared.')],
      'B', 'Families can’t text back through Bus Comms. They’re asked to call camp, and camp passes along what you need.'),
    q('q3', 'Bus Comms says “Session expired — please log in again.” What do you do?', [
      o('A', 'Log back in with your PIN.'),
      o('B', 'Delete the app.', 'Just log in again.'),
      o('C', 'Use your personal phone’s texting app instead.', 'Always text families through Bus Comms.')],
      'A', 'Log back in with your PIN: the last four digits of your phone plus your two-digit bus number.'),
  ] };

  C['p2-multistop'] = { video: 'videos/p2-multistop', checks: [
    q('q1', 'You’re running late to just one stop. What do you use?', [
      o('A', 'Message by Stop, with only that stop checked.'),
      o('B', 'Broadcast.', 'That goes to the whole bus.'),
      o('C', 'Text each family at that stop one by one.', 'Message by Stop does it in one send.')],
      'A', 'Message by Stop lets you text only the families at the stops you check.'),
    q('q2', 'On the way home, some updates go out on their own when the bus passes certain spots. Do you send those?', [
      o('A', 'No. They go out automatically.'),
      o('B', 'Yes, every time.', 'They’re automatic.')],
      'A', 'Those updates go out automatically. You don’t need to send them.'),
  ], practice: [
    { type: 'app', id: 'a-ms-location', title: 'Tell families where Bus 70 is', setup: { bus: '70', clock: '2027-07-07T16:25:00' },
      prompt: 'You’re Bus 70 heading home. You just drove into Hoboken. Let every family know with one tap.',
      hint: 'Tap the 📍 Entered Hoboken button at the top of your contact list.',
      goal: [{ event: 'location', id: 'hoboken', miss: 'That was a different 📍 button. You just entered Hoboken.' }], why: 'One tap told all three stops. The 📍 buttons send a ready-made message to the stops still ahead.' },
    { type: 'app', id: 'a-ms-stop', title: 'Message one stop', setup: { bus: '70', clock: '2027-07-07T16:35:00' },
      prompt: 'You’ll be about 10 minutes late to PS16 only. Text just the PS16 families.',
      hint: 'Tap 🚏 Message by Stop, check PS16 only, type your message, then Send.',
      goal: [{ event: 'broadcast', stops: 'PS16', miss: 'That went to more stops than PS16. Check only PS16 and send again.' }], why: 'Only the PS16 families got it. Message by Stop keeps the other stops from getting news that isn’t theirs.' },
  ] };
})();
