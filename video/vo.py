import asyncio, json, edge_tts, subprocess
VOICE = 'en-US-AndrewNeural'
LINES = {
 's1': "Every day, millions of people get a message like this.",
 's2': "Scammers stole over one trillion dollars in a single year. And the people hit hardest are our parents, our grandparents, and students far from home.",
 's3': "Meet TrustLens. An A.I. scam shield that sees through scams, before they see you.",
 's4': "Paste any suspicious message. A transformer model scores it right inside your browser, so your message stays private.",
 's5': "In under a second, you get a risk score, and every red flag is highlighted right inside the message.",
 's6': "It unmasks lookalike links, and shows exactly which scam tactics the A.I. detected, in plain language.",
 's6b': "Need more help? The built-in A.I. assistant explains the result in your own language, and answers your follow-up questions, like a patient friend.",
 's7': "Only have a screenshot? On-device OCR reads it for you.",
 's8': "Real messages from real friends? They stay green.",
 's9': "It even understands Vietnamese scams. And with one tap, it reads the report aloud for grandparents, or warns the whole family chat.",
 's10': "With Scam Dojo, anyone can train their instincts, one message at a time.",
 's11': "On-device A.I. plus a large language model. Private, explainable, and free for everyone.",
 's12': "TrustLens. Pause. Check. Stay safe.",
}
async def gen(k, text):
    c = edge_tts.Communicate(text, VOICE, rate='+4%', pitch='-2Hz', boundary='WordBoundary')
    words = []
    with open(f'd:/buildchallenge4.0/video/vo/{k}.mp3', 'wb') as f:
        async for ch in c.stream():
            if ch['type'] == 'audio': f.write(ch['data'])
            elif ch['type'] == 'WordBoundary':
                words.append({'w': ch['text'], 't': ch['offset']/1e7, 'd': ch['duration']/1e7})
    return words
async def main():
    meta = {}
    for k, t in LINES.items():
        words = await gen(k, t)
        dur = float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'd:/buildchallenge4.0/video/vo/{k}.mp3']).decode().strip())
        meta[k] = {'text': t, 'dur': dur, 'words': words}
        print(k, round(dur,2), len(words))
    json.dump(meta, open('d:/buildchallenge4.0/video/vo/meta.json','w'), indent=1)
asyncio.run(main())
