import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width':540,'height':760}, device_scale_factor=2)
    pg.goto('file:///d:/buildchallenge4.0/video/sms.html'); pg.screenshot(path='d:/buildchallenge4.0/samples/scam-sms.png'); b.close()
