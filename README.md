# W2W Coaching Dashboard

A phone-first coaching organiser designed for GitHub Pages.

## What is included

- Daily coaching diary
- Weekly coaching diary
- Paid / not-paid status
- Today's booked, paid and outstanding values
- Weekly, monthly and yearly income totals
- Monthly income chart
- Player database
- Coaching notes per player
- Demo mode so the site works immediately
- Google Apps Script bridge for a Google Sheet
- Optional Google Calendar import into the Bookings sheet

## 1. Test it first

Upload all files in this folder to a GitHub repository and enable GitHub Pages.

This package is now connected to your live Google Apps Script endpoint in `config.js`, with `demoMode: false`.

## 2. Create the Google Sheet

Create a Google Sheet with exactly these three tabs.

### Bookings

Row 1 headers:

`Date | Start Time | End Time | Player | Session Type | Fee | Paid | Payment Method | Focus / Notes`

Example:

`19/08/2026 | 16:00 | 17:00 | Jack Evans | 1:1 Batting | 50 | Yes | Card | Playing straight`

Use `Yes` or `No` in the Paid column.

### Players

Row 1 headers:

`Player ID | Name | Age Group | Batting | Bowling | Contact | Email | General Notes`

### Session Notes

Row 1 headers:

`Date | Player | Coaching Note`

Each new note is simply another row. The dashboard groups them automatically under the player's profile.

## 3. Connect the Sheet to GitHub

In the Google Sheet:

1. Extensions → Apps Script.
2. Replace the starter code with `google-apps-script/Code.gs` from this package.
3. Set the Apps Script project time zone to the same time zone you use for coaching.
4. Deploy → New deployment → Web app.
5. Run as yourself.
6. Choose the access setting appropriate for how you want the dashboard to be used.
7. Authorise the script.
8. Copy the Web App URL ending `/exec`.
9. Open `config.js` in GitHub and paste that URL into `apiUrl`.
10. Change `demoMode: true` to `demoMode: false`.

The dashboard will then read the live Sheet instead of sample data.

## 4. Optional Google Calendar workflow

The Apps Script can import coaching events from a Google Calendar.

The easiest event format is:

Title:

`COACHING - Jack Evans`

Description:

`Type: 1:1 Batting`
`Fee: 50`
`Paid: Yes`
`Payment: Card`
`Focus: Playing straight`

In `Code.gs`, `CALENDAR_ID` is currently `primary`. You can instead create a separate Google Calendar called Coaching and paste its Calendar ID there.

To test the import, open your deployed Web App URL and add:

`?action=syncCalendar`

The script looks for calendar events beginning `COACHING -` and adds any new ones to the Bookings tab.

## Suggested workflow

- Put your coaching appointments in Google Calendar.
- Use the Google Sheet for payment status and detailed player/session records.
- Use the GitHub dashboard as the attractive day-to-day view on your phone.

## Important privacy note

The demo contains fake names/data. Before putting real player or parent contact information online, decide who should have access to the dashboard. Do not make personal contact details publicly available through a public GitHub Pages site.


## Live connection added

This build is pre-configured to use the supplied Apps Script `/exec` URL. The app normalises the current sheet headers created for **Bookings**, **Players**, and **Session Notes**, including UK-formatted dates, £ values, Paid? Yes/No, and detailed coaching notes.
