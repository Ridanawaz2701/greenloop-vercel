"""Captures the README screenshots from the running app (http://localhost:5000). Run after `npm run seed` and `npm run build`."""
import json, re, sys, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = 'http://localhost:5000'
OUT = Path(__file__).parent
PASS = 'Demo@12345'

def get(path):
    return json.load(urllib.request.urlopen(BASE + path))

slots = {(s['zone'], s['day']): s['id'] for s in get('/api/slots')['slots']}
SAT_MON = slots[('Satellite Town', 'Monday')]
BAHRIA_MON = slots[('Bahria Town Phase 4', 'Monday')]
BAHRIA_WED = slots[('Bahria Town Phase 4', 'Wednesday')]

def snap(page, name, full=False, clip_h=None, keep_scroll=False):
    if not keep_scroll:
        page.evaluate('window.scrollTo(0, 0)'); page.wait_for_timeout(120)
    kw = {'path': str(OUT / name), 'full_page': full}
    if clip_h and not full:
        kw['clip'] = {'x': 0, 'y': 0, 'width': page.viewport_size['width'], 'height': clip_h}
    page.screenshot(**kw)
    print('saved', name)

def login(page, email):
    page.goto(BASE + '/login')
    page.fill('#email', email); page.fill('#password', PASS)
    page.click('button:has-text("Log in")')
    page.wait_for_selector('.site-header .user-chip', state='attached')

with sync_playwright() as p:
    b = p.chromium.launch()
    def ctx(w=1280, h=800):
        c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1)
        return c, c.new_page()

    # ---------- public pages ----------
    c, pg = ctx()
    pg.goto(BASE + '/'); pg.wait_for_selector('.slot:not(.skeleton)'); pg.wait_for_timeout(300)
    snap(pg, '01-home-desktop.png', full=True)
    pg.fill('#f-q', 'glass'); pg.select_option('#f-zone', 'Bahria Town Phase 4'); pg.wait_for_timeout(700)
    pg.locator('.filters').scroll_into_view_if_needed()
    snap(pg, '02-slots-filtered.png', full=True)
    pg.fill('#f-q', 'zzzz-nothing'); pg.select_option('#f-zone', ''); pg.wait_for_selector('.state-empty'); pg.wait_for_timeout(300)
    snap(pg, '03-state-empty.png', clip_h=760)
    c.close()

    c, pg = ctx()   # loading state: hold the slots request open
    held = []
    pg.route(re.compile(r'/api/slots(\?.*)?$'), lambda r: held.append(r))
    pg.goto(BASE + '/'); pg.wait_for_selector('.skeleton'); pg.wait_for_timeout(300)
    snap(pg, '04-state-loading.png', clip_h=900)
    pg.unroute(re.compile(r'/api/slots(\?.*)?$'))
    c.close()

    c, pg = ctx()   # error state: the network call fails
    pg.route(re.compile(r'/api/slots(\?.*)?$'), lambda r: r.abort())
    pg.goto(BASE + '/'); pg.wait_for_selector('.state-error'); pg.wait_for_timeout(300)
    snap(pg, '05-state-error.png', clip_h=900)
    c.close()

    c, pg = ctx(390, 844)   # mobile
    pg.goto(BASE + '/'); pg.wait_for_selector('.slot:not(.skeleton)'); pg.wait_for_timeout(300)
    snap(pg, '06-home-mobile.png', clip_h=1500)
    pg.click('.menu-btn'); pg.wait_for_timeout(200)
    pg.evaluate('window.scrollTo(0,0)')
    snap(pg, '07-mobile-menu.png', clip_h=520)
    c.close()

    # ---------- auth ----------
    c, pg = ctx()
    pg.goto(BASE + '/request'); pg.wait_for_selector('.auth-card')   # protected: redirected to login
    snap(pg, '08-login-required.png', clip_h=760)
    pg.fill('#email', 'ayesha@greenloop.test'); pg.fill('#password', 'WrongPassword1')
    pg.click('button:has-text("Log in")'); pg.wait_for_selector('.alert-error')
    snap(pg, '09-login-failed.png', clip_h=760)
    pg.goto(BASE + '/register'); pg.wait_for_selector('.auth-card')
    pg.fill('#name', 'Al'); pg.fill('#email', 'not-an-email'); pg.fill('#password', 'short')
    pg.click('button:has-text("Sign up")'); pg.wait_for_selector('.field-error')
    snap(pg, '10-register-validation.png', clip_h=800)
    c.close()

    # ---------- a brand-new resident: empty state ----------
    c, pg = ctx()
    pg.goto(BASE + '/register'); pg.wait_for_selector('.auth-card')
    pg.fill('#name', 'Maryam Tariq'); pg.fill('#email', 'maryam.demo@greenloop.test'); pg.fill('#password', 'Recycle2026')
    pg.click('button:has-text("Sign up")'); pg.wait_for_selector('.toast')
    pg.goto(BASE + '/my-requests'); pg.wait_for_selector('.state-empty'); pg.wait_for_timeout(300)
    snap(pg, '11-my-requests-empty.png', clip_h=720)
    c.close()

    # ---------- resident (Ayesha) ----------
    c, pg = ctx()
    login(pg, 'ayesha@greenloop.test')
    pg.goto(BASE + f'/request?slot={BAHRIA_MON}'); pg.wait_for_selector('#name')
    pg.click('button:has-text("Submit request")')   # empty submit -> validation
    pg.wait_for_selector('.field-error')
    snap(pg, '12-request-validation.png', full=True)

    pg.fill('#phone', '0300-1234567'); pg.fill('#address', 'House 14, Street 6, Saddar')
    pg.check('label:has-text("Paper & newspaper") input'); pg.fill('#weight', '12')
    pg.click('button:has-text("Submit request")'); pg.wait_for_selector('.alert-error')   # server rule: same-day clash
    pg.wait_for_timeout(300)
    snap(pg, '13-request-server-rule.png', full=True)

    pg.goto(BASE + f'/request?slot={BAHRIA_WED}'); pg.wait_for_selector('#name')
    pg.fill('#phone', '0300-1234567'); pg.fill('#address', 'House 14, Street 6, Saddar')
    pg.check('label:has-text("Plastic bottles") input'); pg.check('label:has-text("Glass") input'); pg.fill('#weight', '14')
    pg.fill('#notes', 'Gate 2, ring the bell'); pg.wait_for_timeout(200)
    snap(pg, '14-request-form-filled.png', full=True)
    pg.click('button:has-text("Submit request")'); pg.wait_for_selector('.toast'); pg.wait_for_selector('.req')
    pg.wait_for_timeout(500)
    snap(pg, '15-my-requests.png', full=True)

    pg.locator('.req', has_text='Bahria Town Phase 4').locator('a:has-text("Edit")').first.click(); pg.wait_for_selector('#name')
    pg.wait_for_timeout(300)
    snap(pg, '16-edit-request.png', full=True)
    pg.goto(BASE + '/my-requests'); pg.wait_for_selector('.req')
    pg.locator('.req', has_text='Bahria Town Phase 4').locator('button:has-text("Cancel request")').click(); pg.wait_for_selector('.dialog')
    snap(pg, '17-cancel-dialog.png', clip_h=800)
    pg.keyboard.press('Escape')

    pg.goto(BASE + '/coordinator'); pg.wait_for_selector('.state-error')    # wrong role
    snap(pg, '18-forbidden-403.png', clip_h=620)
    c.close()

    # ---------- coordinator ----------
    c, pg = ctx()
    login(pg, 'coordinator@greenloop.test')
    pg.goto(BASE + '/coordinator'); pg.wait_for_selector('.table'); pg.wait_for_timeout(500)
    snap(pg, '19-coordinator-dashboard.png', full=True)
    pg.select_option('#r-status', 'pending'); pg.wait_for_timeout(700)
    snap(pg, '20-dashboard-filtered.png', full=True)
    pg.locator('tr', has_text='Bilal Ahmed').locator('button:has-text("Reject")').first.click(); pg.wait_for_selector('.dialog')
    pg.fill('#note', 'Outside our collection area this week.'); pg.wait_for_timeout(200)
    snap(pg, '21-reject-dialog.png', clip_h=800)
    pg.keyboard.press('Escape')
    pg.locator('tr', has_text='Ayesha Khan').locator('button:has-text("Confirm")').first.click(); pg.wait_for_selector('.dialog')
    pg.click('.dialog button:has-text("Confirm")'); pg.wait_for_selector('.toast'); pg.wait_for_timeout(700)
    snap(pg, '22-status-changed.png', clip_h=900)

    pg.goto(BASE + '/coordinator/slots'); pg.wait_for_selector('.table'); pg.wait_for_timeout(300)
    snap(pg, '23-manage-slots.png', full=True)
    pg.click('button:has-text("Add slot")'); pg.wait_for_selector('.slot-form')
    pg.fill('#s-zone', 'X'); pg.fill('#s-time', 'morning'); pg.fill('#s-cap', '0'); pg.fill('#s-kg', '500')
    pg.click('.slot-form button[type=submit]'); pg.wait_for_selector('.slot-form .field-error'); pg.wait_for_timeout(200)
    snap(pg, '24-slot-form-validation.png', full=True)
    c.close()

    c, pg = ctx(390, 844)   # coordinator on a phone
    login(pg, 'coordinator@greenloop.test')
    pg.goto(BASE + '/coordinator'); pg.wait_for_selector('.table'); pg.wait_for_timeout(500)
    pg.evaluate("document.querySelector('h2.section-title').scrollIntoView()"); pg.wait_for_timeout(300)
    pg.evaluate('window.scrollBy(0, 330)'); pg.wait_for_timeout(300)
    snap(pg, '25-dashboard-mobile.png', keep_scroll=True)
    c.close()

    # ---------- API docs ----------
    c, pg = ctx(1280, 900)
    pg.goto(BASE + '/api/docs'); pg.wait_for_selector('.opblock'); pg.wait_for_timeout(500)
    snap(pg, '26-api-docs.png', full=True)
    c.close()
    b.close()
