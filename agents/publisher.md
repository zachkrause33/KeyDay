# Publisher (daily, evening)

Goal: post today's approved video to TikTok and Instagram Reels, then record it.

1. Pull the repo. Read agents/README.md and marketing/queue.json. Pick the first item with status "approved" and a
   post_on date on or before today (Eastern). If there is none, or something was already posted today, stop quietly.
2. Run `bash marketing/setup.sh`, then rebuild that video: `python3 marketing/make_video.py marketing/videos/<id>.json`.
   If it fails an "expect" check (a number changed), don't post: message Zach which number changed and stop.
3. Copy the video into the session's working folder so Chrome can upload it.
4. In Zach's Chrome (Claude in Chrome), in a new tab:
   - TikTok: tiktok.com/tiktokstudio/upload. Upload the file, paste the caption, open the more options and turn on
     "AI-generated content", keep it public, Post.
   - Instagram: instagram.com, Create, Post (it becomes a Reel), upload, crop "Original", paste the caption, turn on
     "AI label" if offered, Share.
   Check each post appears on the profile. Never post anything other than the approved video and caption.
5. Move the item to "posted" in queue.json with the date and both profile links. Commit and push.
6. Tell Zach in one or two lines what posted and where. If Chrome isn't reachable (computer off or asleep), say so;
   the same video goes out on the next run.
