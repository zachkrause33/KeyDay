# Marketing team (weekly, Saturdays)

Goal: next week's videos (Sunday to Saturday), ready for Zach to approve in one look. Target 7, one a day.

1. Setup: pull the repo, run `bash marketing/setup.sh`. Read CLAUDE.md, agents/README.md, marketing/README.md,
   marketing/queue.json, marketing/research.md (newest entry) and the scripts in marketing/videos/.
2. Strategist (you): pick next week's topics. Mix: about 2 product overviews or feature tours, 3 "the real number"
   money explainers (cash to close, PMI, what 0.25% costs, FHA vs conventional, tax jump after a sale, selling costs,
   seller credits), 1 offer-process explainer, 1 from the researcher's ideas or a common buyer question. Don't repeat a
   topic posted in the last 3 weeks. Use different states and prices across the week.
3. Scriptwriter (sub-agent): write each script as marketing/videos/NN-name.json in the existing format (full-screen
   layout; hook in the first sentence; 20 to 40 seconds; numbers spoken as words; an "expect" check for every number
   said; end card beat; a "note" line; a caption with 3 to 5 hashtags). Get the numbers by running the site first
   (the probe approach in make_video.py), never from memory.
4. Reviewer (a separate sub-agent that did not write them): check every script against agents/README.md rules and the
   site; fix or drop anything that fails. Report what changed.
5. Producer: build each video with make_video.py. A failed "expect" means a number changed: fix the script, rebuild.
   Look at a frame sheet of each video (scale down frames) to check it shows what the voice says and ends on the card.
6. Add each to marketing/queue.json with status "review", the post_on date, and the caption. Commit and push.
7. Send Zach the videos (SendUserFile) and one short message: the week's list (date, topic, one line each) and
   "Reply 'approve all', or name any to change or drop."
8. If Zach answers in this session: mark approved items ("approved": "Zach, <date> (chat)"), make any changes he asks,
   rebuild, commit and push. If he doesn't answer, leave them in review; nothing posts.
