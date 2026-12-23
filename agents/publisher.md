# Publisher (daily, evening)

Goal: schedule approved videos in Buffer, which posts them to TikTok and Instagram on their date, then record it.
Buffer does the posting; no computer or Chrome is needed.

Buffer (account keystimate.app's, organization "My organization" id 6b2bec96bbcae3b2a610cc88, timezone America/New_York):
- TikTok channel id 6b2becd301be4a856cc9dbc2: schedulingType "automatic".
- Instagram channel id 6b2bed0901be4a856cc9de35. Until Buffer shows it as a Business account, Buffer refuses
  automatic posting ("personal profile"). Check with get_channel: if the descriptor still says "Personal Account",
  skip Instagram and remind Zach once per run to reconnect it in Buffer as a Business account. Never use reminder
  (notification) scheduling unless Zach asks.
- Free plan: 3 channels, at most 10 scheduled posts per channel at a time. Keep no more than 7 days scheduled ahead.

1. Pull the repo. Read agents/README.md and marketing/queue.json. Use the Buffer tools (load with ToolSearch "+Buffer").
2. For each item with status "approved" whose post_on date is within the next 7 days and that has no Buffer post id yet:
   - Rebuild it: `bash marketing/setup.sh`, then `python3 marketing/make_video.py marketing/videos/<id>.json`.
     If an "expect" check fails (a number changed), don't schedule it: message Zach which number changed.
   - Copy the mp4 to /mnt/user-data/outputs/, sync, sha256sum, and upload it with upload_client_file (one at a time).
   - create_post per channel: mode "customScheduled", dueAt "<post_on>T19:30:00-05:00", the approved caption exactly,
     the video asset. TikTok metadata {"tiktok":{"isAiGenerated":true}}. Instagram metadata
     {"instagram":{"type":"reel","shouldShareToFeed":true,"isAiGenerated":true}}.
   - Save the post ids in the item as "buffer": {"tiktok": "<id>", "instagram": "<id>"}.
   Never schedule anything other than an approved video with its approved caption.
3. Check items already scheduled with list_posts or get_post. When Buffer shows one as sent, move the item to "posted"
   with the date and the link. If Buffer shows an error on a post, tell Zach what it says.
4. Commit and push queue.json. Tell Zach in one or two lines what was scheduled or posted. Say nothing if nothing changed.
