import { Gantt, ProjectModel } from '@bryntum/gantt-enterprise';
// Registers Scheduler widgets used on the Gantt, such as the undoredo toolbar widget.
import '@bryntum/scheduler-enterprise';
import './style.css';

// All scenarios share the same working week: Mon–Fri, weekends non-working.
// Mon 2026-07-06 is the common anchor date.
const weekendCalendar = {
    id        : 'standard',
    name      : 'Standard (Mon–Fri)',
    intervals : [
        {
            recurrentStartDate : 'on Sat',
            recurrentEndDate   : 'on Mon',
            isWorking          : false
        }
    ]
};

const extraTasks = [
    { id : 10, name : 'Documentation',     startDate : '2026-07-06', duration : 3 },
    { id : 11, name : 'Testing',            startDate : '2026-07-09', duration : 2 },
    { id : 12, name : 'Code Review',        startDate : '2026-07-13', duration : 1 },
    { id : 13, name : 'Deployment Prep',    startDate : '2026-07-14', duration : 2 },
    { id : 14, name : 'Training',           startDate : '2026-07-16', duration : 3 },
    { id : 15, name : 'Risk Assessment',    startDate : '2026-07-06', duration : 4 },
    { id : 16, name : 'Stakeholder Review', startDate : '2026-07-20', duration : 2 },
    { id : 17, name : 'Budget Sign-off',    startDate : '2026-07-22', duration : 1 },
    { id : 18, name : 'Legal Review',       startDate : '2026-07-23', duration : 3 },
    { id : 19, name : 'Handover',           startDate : '2026-07-28', duration : 2 }
];

const scenarios = {
    'undo-cascade' : {
        label : '1. Undo after a cascade drag',
        note  : 'Drag Foundation right ~5 working days, then click Undo. One undo should restore the whole chain exactly.',
        tasks : [
            { id : 1, name : 'Foundation', startDate : '2026-07-06', duration : 3 },
            { id : 2, name : 'Framing', startDate : '2026-07-16', duration : 3 },
            { id : 3, name : 'Roofing', startDate : '2026-07-28', duration : 3 }
        ],
        dependencies : [
            { id : 1, fromTask : 1, toTask : 2 },
            { id : 2, fromTask : 2, toTask : 3 }
        ]
    },
    'ff-dependency' : {
        label : '2. Finish-to-Finish dependency',
        note  : 'Extend "Write chapters" — "Review chapters" finish should stay aligned with its finish.',
        tasks : [
            { id : 1, name : 'Write chapters', startDate : '2026-07-06', duration : 5 },
            { id : 2, name : 'Review chapters', startDate : '2026-07-08', duration : 3 }
        ],
        dependencies : [
            { id : 1, fromTask : 1, toTask : 2, type : 3 } // 3 = FinishToFinish
        ]
    },
    'must-start-on' : {
        label : '3. Must Start On vs dependency push',
        note  : 'Extend "Prepare board pack" past Jul 13 — "Board review" is pinned to Jul 13 and a conflict should be surfaced.',
        tasks : [
            { id : 1, name : 'Prepare board pack', startDate : '2026-07-06', duration : 5 },
            {
                id             : 2,
                name           : 'Board review',
                startDate      : '2026-07-13',
                duration       : 1,
                constraintType : 'muststarton',
                constraintDate : '2026-07-13'
            }
        ],
        dependencies : [
            { id : 1, fromTask : 1, toTask : 2 }
        ]
    }
};

const scenarioSelect = document.getElementById('scenario');
const statusEl = document.getElementById('status');
let gantt = null;

for (const [key, sc] of Object.entries(scenarios)) {
    const opt = document.createElement('option');
    opt.value = key;
    opt.textContent = sc.label;
    scenarioSelect.appendChild(opt);
}

function loadScenario(key) {
    const sc = scenarios[key];

    gantt?.destroy();

    const project = new ProjectModel({
        calendar               : 'standard',
        // The weekend-only calendar has 24h working weekdays, so a "day" of
        // duration must equal 24 working hours.
        hoursPerDay            : 24,
        // Pin loaded dates and user edits so scenarios test dependency
        // propagation rather than default ASAP rescheduling.
        autoSetConstraints     : true,
        addConstraintOnDateSet : true,
        calendars              : [weekendCalendar],
        tasks                  : [...sc.tasks, ...extraTasks],
        dependencies           : sc.dependencies,
        // Record each change as one undoable transaction.
        stm                    : { autoRecord : true }
    });

    gantt = new Gantt({
        appendTo   : 'app',
        project,
        startDate  : '2026-07-04',
        endDate    : '2026-08-15',
        viewPreset : 'weekAndDayLetter',
        // Bryntum's own undo/redo buttons; the widget activates the
        // project's State Tracking Manager.
        tbar       : [{ type : 'undoredo', text : true, items : { transactionsCombo : null } }],
        columns    : [
            { type : 'name', width : 230 },
            { type : 'startdate', width : 130 },
            { type : 'enddate', width : 130 }
        ]
    });

    project.commitAsync().then(() => {
        statusEl.textContent = sc.note;
    });
}

scenarioSelect.addEventListener('change', e => loadScenario(e.target.value));

loadScenario('undo-cascade');
