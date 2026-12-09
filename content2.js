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
      { title: 'Welcome aboard', points: [
        'Thank you for being one of Deerkill’s bus counselors!',
        'Every day, more than 500 campers ride almost 50 buses from NYC, the Hoboken area, Montclair, and Bergen, Orange, Rockland and Westchester counties.',
        'A camper’s day starts when they get on the bus. You’re the first and last counselor they see each day, and sometimes the only counselor parents meet in person.'] },
      { title: 'Safety rules', points: [
        'Everyone stays seated while the bus is moving.',
        'Everyone wears a seatbelt.',
        'Flippers & Dolphins campers (ages 3 and 4) must sit in a safety harness. They’ll need your help.',
        'Keep the volume low enough that the driver isn’t distracted.',
        'If a camper keeps being disrespectful or unsafe, fill out an Incident Report so camp can solve it quickly.'] },
      { title: 'Talking with parents', points: [
        'Get off the bus at every pickup and drop-off.',
        'Smiles go a long way.',
        'Keep conversations short so the bus stays on schedule.',
        'Encourage parents to call camp with questions or concerns.'],
        note: 'Every bus uses the Bus Comms app on your own phone to text families. There are no separate camp cell phones, and families never see your number.' },
      { title: 'Reaching camp', points: [
        'Call the camp office: 845-354-1466.',
        'Text camp (counselors only): 845-418-3337. This line is text only, so don’t call it.',
        'In Bus Comms, the Camp button on the bottom bar does both.',
        'Checking on a camper, running late, or just have a question? The Transportation Team is there to help.'] },
      { title: 'Going to be absent?', points: [
        'Every absence: fill out the staff absence form. No exceptions.',
        'Less than 24 hours away? The form is still required, AND you must also call or text camp. Emailing directors@deerkilldaycamp.com also counts as reaching camp.',
        'Calling or texting never replaces the form.'],
        note: 'This replaces “If you will be absent, email directors@” in the slides.' },
      { title: 'Your bus team', points: [
        'Bus Captain: the main counselor for the route. Takes attendance, greets parents, helps campers on and off, talks with camp, manages behavior, runs Bus Games and activities, and supports the driver.',
        'Bus Buddy: supports the Captain and is ready to step in as Captain.',
        'Driver: a professional, licensed driver who drives the route and works with you.'],
        note: 'Some buses also have a Co-Captain, an Assistant Captain, or a Sub for the day.' },
      { title: 'The camp office team', points: [
        'Open 7:00 AM to 6:30 PM every camp day.',
        'Dennis (Head of Transportation), Todd (Director), Lyndsey (Head of Summer Programming), Taylor (Assistant Head of Summer Programming), Pam (Camp Administrator), and Traci, Dara and Carina in the downtown camp office.'] },
      { title: 'Your daily schedule', points: [
        '7:30–8:45 · Morning pickups (exact times depend on your route)',
        '8:50–9:30 · Buses arrive in the lower parking lot',
        '3:45–4:00 · Afternoon attendance and loading',
        '4:00–4:10 · Buses leave Deerkill',
        '4:30 to last drop-off · Afternoon drop-offs'] },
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
      { title: 'Shortest, safest ride', points: [
        'Every route is planned to give campers and staff the shortest, safest ride.',
        'Traffic, construction, or a problem that keeps happening on your route? Tell Dennis so the route can be adjusted.'] },
      { title: 'Your route', points: [
        'Before camp you’ll get your morning and afternoon stop lists and turn-by-turn directions.',
        'The order can be different in the morning and the afternoon.',
        'Never change the order of your route without talking to Dennis or calling the camp office.'] },
      { title: 'Sessions and who rides', points: [
        'Routes are planned for the 1st Session (first four weeks) or the 2nd Session (last four weeks).',
        'Some campers ride all four weeks; others only one or two.',
        'Your route sheet shows everyone scheduled for the session. Paperless attendance shows who should be on the bus each day.'] },
      { title: 'Reading your stop list', points: [
        'Staff riders are listed with “Staff” before their name.',
        'Pickup and drop-off times are estimates. Families get a 15-minute window.',
        'A camper’s enrolled weeks are listed, and they can change.'] },
      { title: 'Behavior on the bus', points: [
        'Expect good behavior from every camper.',
        'Set your rules and expectations right away.',
        'Deal with issues when they happen, before they grow.',
        'Fill out an Incident Report when a camper keeps being disrespectful or won’t follow instructions.'] },
      { title: 'Keeping the ride fun', points: [
        'Many rides are around 45 minutes.',
        'Camp provides a daily activity: Mad Libs, Bingo, puzzles, or origami.',
        'Every bus gets a Bluetooth speaker for age-appropriate music, and there’s a Deerkill Spotify playlist for the rides.'],
        note: 'Every bus also plays Bus Games in the Bus Comms app: a morning game Tuesday–Friday and an afternoon puzzle Tuesday–Thursday.' },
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
      { title: 'Attendance, twice a day', points: [
        'Take attendance every morning and every afternoon, on your phone.',
        'Morning: as campers board the bus. Finish before you arrive at camp.',
        'Afternoon: before loading the bus, as campers arrive with their bags.'] },
      { title: 'Getting into attendance', points: [
        'Attendance is in CampInTouch. Sign in with the account you used for your application and camp forms.',
        'Add CampInTouch to your phone’s home screen so it’s one tap away.'],
        note: 'The Attendance button on the Bus Comms bottom bar opens CampInTouch for you.' },
      { title: 'Attendance codes', points: [
        'Morning · Present: the camper is on the bus.',
        'Morning · Absent: the camper isn’t on the bus, for any reason.',
        'Afternoon · Check In: the camper is at the meeting spot, ready to load.',
        'Afternoon · Check Out: the camper isn’t at the meeting spot before loading.'] },
      { title: 'Exceptions', points: [
        'An “Exception” is any change to a camper’s usual day: absent, late drop-off, early pickup, an alternate bus, or another note.',
        'Check the Exceptions list every morning and every afternoon for campers on your bus.'] },
      { title: 'Two apps, one picture', points: [
        'Bus Comms highlights campers who are absent, dropped off by a parent, or picked up at camp today.',
        'CampInTouch has the full attendance and the Exceptions list.',
        'Use them together, every run.'],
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
    // The tap-the-screen practice needs Dennis's CampMinder frames (Stage 6); until then the player shows a placeholder.
  };

  C['p1-arrivals'] = {
    cards: [
      { title: 'The shape of the day', points: [
        'Morning: buses arrive at camp between about 8:50 and 9:30.',
        'Afternoon: load when you’re told, after everyone has used the bathroom. Buses leave around 4:00, then follow the route home.'] },
      { title: 'Morning arrival at camp', points: [
        '1. Make sure morning attendance is done.',
        '2. Wait for the “All-Clear” signal from Dennis before unloading.',
        '3. Announce: gather all your belongings.',
        '4. Help campers off the bus and up Happiness Hill. Other staff help them to their groups.',
        '5. Sweep the bus for backpacks, sleeping campers and water bottles.',
        '6. Hand Dennis any Incident Reports. Move quickly through the parking lot.'] },
      { title: 'Afternoon meeting spots', points: [
        'Center Court: Bergen, Montclair, Orange, Rockland and Westchester buses.',
        'Dining Hall (also called the Dining Room): Hoboken, Jersey City and Weehawken buses.',
        'Picnic Grove: NYC buses.',
        'Playdeck: staff kids and campers picked up by parents.'] },
      { title: 'Leaving camp, step by step', points: [
        '1. Check that every camper used the bathroom.',
        '2. Take attendance and check Exceptions. Missing a camper who isn’t on Exceptions? Tell Camp Leadership.',
        '3. Tell camp you have everyone.',
        '4. Wait for the signal.',
        '5. Load the bus.',
        '6. Take attendance once more on the bus.'],
        note: 'Telling camp you have everyone is not the same as the All Done button. All Done is only for after your last drop-off.' },
      { title: 'Dropping off at home', points: [
        'Release campers only to an authorized adult, and check ID until you know who’s who.',
        'Some campers are allowed to Self Release, go into an Empty Home, or go in With Doorman. Make sure they’re inside before you pull away.',
        'No Self Release? You must see a parent or authorized adult. If no one is outside, walk the camper to the door, knock, and be patient.',
        'Adult not on the list or no ID? Call camp right away.',
        'No one home? Check you’re not early for the drop-off window. Call camp before moving to the next stop.'] },
      { title: 'Central stops (Hoboken area)', points: [
        'Same rules: release only to an authorized adult, and check ID.',
        'Some campers are allowed to Self Release and walk home alone.',
        'Adult not on the list or no ID? Call camp right away.',
        'No one there to meet a camper? Text the family through Bus Comms or call camp. Call camp before heading home if you couldn’t drop a camper off.'],
        note: 'This replaces “use the camp phone to text their parents.” Every bus uses Bus Comms.' },
      { title: 'Authorized Grown Ups', points: [
        'In CampInTouch, tap a camper’s name to see their Authorized Grown Ups list.',
        'Parents can add or remove names, so check carefully every time.',
        'Self Release, Empty Home and With Doorman permissions appear on this list.',
        'Check ID for everyone, even parents, until you’re 100% sure.',
        'Never tap a phone number in CampInTouch. It calls from your own phone and shows the family your number. Text families through Bus Comms instead.'] },
      { title: 'Last drop-off done?', points: [
        'Once you’re off the bus and your last camper is dropped off, tap All Done in Bus Comms. You’ll learn more in Part 2.'] },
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
          'Help campers off toward Happiness Hill', 'Sweep the bus', 'Hand Dennis any Incident Reports'] },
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
  ] };
})();
