# 002 · Voice commentary skips the final highlight

**P2 · Fixed**

Enable voice commentary and finish an innings with a wicket or a winning boundary. The engine stops in the same update that adds the highlight. `VoiceCommentary` treats this as a pause and discards the call.

Announce the final highlight once during the transition. Manual pause and mute must still cancel speech.

Voice commentary now detects a newly recorded innings and gives its final highlight priority over queued speech. Chromium tests with a speech mock verified ten calls for ten wickets and cancellation on manual pause and mute.
