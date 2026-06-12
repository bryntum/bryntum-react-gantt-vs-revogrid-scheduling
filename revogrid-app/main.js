import { defineCustomElements } from '@revolist/revogrid/loader';
import { GanttPlugin, defineGanttToolbar } from '@revolist/rv-enterprise-trial';
import '@revolist/rv-pro-trial/dist/rv-pro-trial.css';
import '@revolist/rv-enterprise-trial/dist/rv-enterprise-trial.css';
import './style.css';

defineCustomElements();

// Shared working week: Mon–Fri (ISO weekday numbers 1–5), weekends off.
const standardCalendar = {
    id          : 'cal-standard',
    name        : 'Standard (Mon–Fri)',
    timeZone    : 'UTC',
    workingDays : [1, 2, 3, 4, 5],
    holidays    : [],
    hoursPerDay : 8
};

function task(t) {
    return {
        projectId       : 'p1',
        parentId        : null,
        wbsCode         : String(t.id),
        type            : 'task',
        status          : 'not-started',
        progressPercent : 0,
        calendarId      : 'cal-standard',
        isCritical      : false,
        ...t
    };
}

const extraTasks = [
    task({ id : 't10', name : 'Documentation',     startDate : '2026-07-06', endDate : '2026-07-08', durationDays : 3 }),
    task({ id : 't11', name : 'Testing',            startDate : '2026-07-09', endDate : '2026-07-10', durationDays : 2 }),
    task({ id : 't12', name : 'Code Review',        startDate : '2026-07-13', endDate : '2026-07-13', durationDays : 1 }),
    task({ id : 't13', name : 'Deployment Prep',    startDate : '2026-07-14', endDate : '2026-07-15', durationDays : 2 }),
    task({ id : 't14', name : 'Training',           startDate : '2026-07-16', endDate : '2026-07-20', durationDays : 3 }),
    task({ id : 't15', name : 'Risk Assessment',    startDate : '2026-07-06', endDate : '2026-07-09', durationDays : 4 }),
    task({ id : 't16', name : 'Stakeholder Review', startDate : '2026-07-20', endDate : '2026-07-21', durationDays : 2 }),
    task({ id : 't17', name : 'Budget Sign-off',    startDate : '2026-07-22', endDate : '2026-07-22', durationDays : 1 }),
    task({ id : 't18', name : 'Legal Review',       startDate : '2026-07-23', endDate : '2026-07-27', durationDays : 3 }),
    task({ id : 't19', name : 'Handover',           startDate : '2026-07-28', endDate : '2026-07-29', durationDays : 2 })
];

const scenarios = {
    'undo-cascade' : {
        label : '1. Undo after a cascade drag',
        note  : 'Drag Foundation right ~5 working days, then click Undo in the toolbar. One undo should restore the whole chain exactly.',
        tasks : [
            task({ id : 't1', name : 'Foundation', startDate : '2026-07-06', endDate : '2026-07-09', durationDays : 3 }),
            task({ id : 't2', name : 'Framing', startDate : '2026-07-09', endDate : '2026-07-14', durationDays : 3 }),
            task({ id : 't3', name : 'Roofing', startDate : '2026-07-14', endDate : '2026-08-17', durationDays : 3 })
        ],
        dependencies : [
            { id : 'd1', predecessorTaskId : 't1', successorTaskId : 't2', type : 'finish-to-start', lagDays : 0 },
            { id : 'd2', predecessorTaskId : 't2', successorTaskId : 't3', type : 'finish-to-start', lagDays : 0 }
        ]
    },
    'ff-dependency' : {
        label : '2. Finish-to-Finish dependency',
        note  : 'Extend "Write chapters" — "Review chapters" finish should stay aligned with its finish.',
        tasks : [
            task({ id : 't1', name : 'Write chapters', startDate : '2026-07-06', endDate : '2026-07-10', durationDays : 5 }),
            task({ id : 't2', name : 'Review chapters', startDate : '2026-07-08', endDate : '2026-07-10', durationDays : 3 })
        ],
        dependencies : [
            { id : 'd1', predecessorTaskId : 't1', successorTaskId : 't2', type : 'finish-to-finish', lagDays : 0 }
        ]
    },
    'must-start-on' : {
        label : '3. Must Start On vs dependency push',
        note  : 'Extend "Prepare board pack" past Jul 13 — "Board review" is pinned to Jul 13; the conflict should be surfaced.',
        tasks : [
            task({ id : 't1', name : 'Prepare board pack', startDate : '2026-07-06', endDate : '2026-07-10', durationDays : 5 }),
            task({
                id             : 't2',
                name           : 'Board review',
                startDate      : '2026-07-13',
                endDate        : '2026-07-13',
                durationDays   : 1,
                constraintType : 'must-start-on',
                constraintDate : '2026-07-13'
            })
        ],
        dependencies : [
            { id : 'd1', predecessorTaskId : 't1', successorTaskId : 't2', type : 'finish-to-start', lagDays : 0 }
        ]
    }
};

const scenarioSelect = document.getElementById('scenario');
const statusEl = document.getElementById('status');
const gridHost = document.getElementById('grid-host');
const toolbarEl = document.getElementById('toolbar');
let grid = null;

for (const [key, sc] of Object.entries(scenarios)) {
    const opt = document.createElement('option');
    opt.value = key;
    opt.textContent = sc.label;
    scenarioSelect.appendChild(opt);
}

function loadScenario(key) {
    const sc = scenarios[key];

    grid?.remove();
    toolbarEl.innerHTML = '';

    grid = document.createElement('revo-grid');
    grid.plugins = [GanttPlugin];
    grid.hideAttribution = true;
    grid.source = [...sc.tasks, ...extraTasks];
    grid.columns = [
        { prop : 'name', name : 'Task', size : 160 },
        { prop : 'startDate', name : 'Start', size : 130 },
        { prop : 'endDate', name : 'End', size : 130 }
    ];
    grid.gantt = {
        id                : 'p1',
        name              : 'Scenario project',
        version           : '1.0.0',
        currency          : 'USD',
        timeZone          : 'UTC',
        primaryCalendarId : 'cal-standard',
        updatedAt         : '2026-06-11T00:00:00.000Z',
        zoomPreset        : 'week',
        scheduling        : {
            excludeHolidaysFromDuration : true,
            taskModeDefault             : 'auto'
        },
        visuals : {
            showDependencies : true
        }
    };
    grid.ganttCalendars = [standardCalendar];
    grid.ganttDependencies = sc.dependencies;
    grid.ganttResources = [];
    grid.ganttAssignments = [];

    gridHost.appendChild(grid);

    defineGanttToolbar(toolbarEl, {
        grid,
        controls : {
            history      : true,
            undo         : true,
            redo         : true,
            zoom         : true,
            dependencies : true
        }
    });

    statusEl.textContent = sc.note;
}

scenarioSelect.addEventListener('change', e => loadScenario(e.target.value));

loadScenario('undo-cascade');
