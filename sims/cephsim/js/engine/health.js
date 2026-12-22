// SPDX-License-Identifier: AGPL-3.0-or-later
// `ceph health detail`, assembled.
//
// Check names are Ceph's real ones, so that what you learn here is what you will
// grep for at three in the morning. Where something is not modelled it simply
// does not appear — there are no invented check names in this list.
//
// Not modelled, and therefore never reported: scrub errors, slow ops, clock
// skew, OSDMAP flags, BlueStore warnings, cephx, device health.

import { RATIOS } from './capacity.js';
import { poolWidth, poolMinSize } from './pgmap.js';

const OK = 'HEALTH_OK';
const WARN = 'HEALTH_WARN';
const ERR = 'HEALTH_ERR';

// Ceph's own default (mon_max_pg_per_osd). There is no lower limit by default: mon_pg_warn_min_per_osd is 0, so
// TOO_FEW_PGS never fires unless somebody sets it.
const MAX_PG_PER_OSD = 250;

const pgs = (n) => `${n} ${n === 1 ? 'pg' : 'pgs'}`;

export function clusterHealth(doc, { net, daemons, evals, usage, df }) {
  const checks = [];
  const add = (name, severity, summary, detail = []) =>
    checks.push({ name, severity, summary, detail });

  // ------------------------------------------------------------- monitors --
  const q = net.quorum;
  if (q.configured === 0) {
    if (doc.hosts.length) {
      add('MON_DOWN', WARN, 'no monitors configured',
        ['A cluster with no monitors has no map and no quorum. Add MON to a host.']);
    }
  } else if (!q.hasQuorum) {
    add('MON_DOWN', ERR,
      q.partitioned
        ? `monitors have lost quorum: ${q.largestGroup} of ${q.configured} can see each other, ${q.needed} needed`
        : `${q.configured - q.up} of ${q.configured} monitors down, quorum needs ${q.needed}`,
      [q.partitioned
        ? 'Enough monitors are running, but the network has split them. The cluster '
          + 'serves no I/O at all until they can reach each other again.'
        : 'Without a majority of monitors the cluster serves no I/O at all, however '
          + 'healthy the disks are.']);
  } else if (q.up < q.configured) {
    add('MON_DOWN', WARN, `${q.configured - q.up} of ${q.configured} monitors down`,
      [`Quorum holds with ${q.largestGroup}; ${q.needed} are needed.`]);
  }
  // Ceph has no check for an even number of monitors; the inspector gives that advice as our own hint.

  // -------------------------------------------------------------- manager --
  if (daemons.mgr.configured === 0 && doc.hosts.length) {
    add('MGR_DOWN', WARN, 'no manager configured',
      ['No stats, no dashboard and no balancer. Data is unaffected.']);
  } else if (daemons.mgr.up === 0 && daemons.mgr.configured > 0) {
    add('MGR_DOWN', WARN, 'no active manager',
      ['Stats, the dashboard and the balancer stop. Data is unaffected.']);
  }

  // -------------------------------------------------------------- OSDs -----
  const allOsds = doc.hosts.flatMap((h) => h.osds.map((o) => ({ o, h })));
  const down = allOsds.filter(({ o, h }) =>
    o.up === false || h.up === false || net.unreachableHosts.has(h.id));
  if (down.length) {
    const hosts = [...new Set(down.map(({ h }) => h.id))];
    const whole = hosts.filter((id) => {
      const h = doc.hosts.find((x) => x.id === id);
      return h.osds.length && h.osds.every((o) =>
        down.some((d) => d.o.id === o.id));
    });
    add('OSD_DOWN', WARN, `${down.length} osds down`,
      down.slice(0, 8).map(({ o, h }) =>
        `osd.${o.id} (${h.name}) — ${net.reasons.get(h.id) || (h.up === false ? 'host is down' : 'marked down')}`));
    if (whole.length) {
      add('OSD_HOST_DOWN', WARN, `${whole.length} host${whole.length === 1 ? '' : 's'} (${down.length} osds) down`,
        whole.map((id) => {
          const h = doc.hosts.find((x) => x.id === id);
          return `${h.name} — ${net.reasons.get(id) || 'down'}`;
        }));
    }
  }
  // An OSD that is only out raises nothing: `ceph -s` shows it in "x up, y in", and Ceph has no check for it.

  // ------------------------------------------------------------ fullness ---
  const named = (ids) => ids.slice(0, 8).map((id) => {
    const u = usage.get(id);
    return `osd.${id} is ${(u.ratio * 100).toFixed(1)}% full`;
  });
  if (df.full.length) {
    add('OSD_FULL', ERR, `${df.full.length} osds full`,
      [...named(df.full), `Writes stop at ${RATIOS.full * 100}%.`]);
  }
  if (df.backfillfull.length) {
    add('OSD_BACKFILLFULL', WARN, `${df.backfillfull.length} osds backfillfull`,
      [...named(df.backfillfull), `Backfill into these stops at ${RATIOS.backfillfull * 100}%.`]);
  }
  if (df.nearfull.length) {
    add('OSD_NEARFULL', WARN, `${df.nearfull.length} osds nearfull`,
      [...named(df.nearfull),
       'A cluster is as full as its fullest OSD, not as full as its average.']);
  }

  // ----------------------------------------------------------------- PGs ---
  let inactive = 0, degraded = 0, misplaced = 0, totalPgs = 0;
  const availDetail = [], degradedDetail = [];
  for (const ev of evals) {
    totalPgs += ev.pool.pg_num;
    inactive += ev.inactive;
    degraded += ev.degraded;
    misplaced += ev.misplaced;
    if (ev.inactive) {
      availDetail.push(`pool ${ev.pool.name}: ${pgs(ev.inactive)} below min_size `
        + `${poolMinSize(ev.pool)} of ${poolWidth(ev.pool)}`);
    }
    if (ev.degraded) degradedDetail.push(`pool ${ev.pool.name}: ${pgs(ev.degraded)} degraded`);
  }
  if (inactive) {
    // A warning in Ceph too (PGMap.cc), however bad it is for the clients.
    add('PG_AVAILABILITY', WARN, `Reduced data availability: ${pgs(inactive)} inactive`,
      [...availDetail, 'Clients block on these PGs. Ceph reports this only as HEALTH_WARN, although for them it is '
        + 'an outage.']);
  }
  if (degraded) {
    // Ceph puts an object count in front of this; objects are not modelled, so only the PGs are counted.
    add('PG_DEGRADED', WARN, `Degraded data redundancy: ${pgs(degraded)} degraded`, degradedDetail);
  }
  if (misplaced) {
    add('OBJECT_MISPLACED', WARN, `${pgs(misplaced)} misplaced`,
      ['Data is safe but not where CRUSH now wants it; backfill will move it.']);
  }

  // --------------------------------------------------------- pool sizing ---
  const inOsds = allOsds.filter(({ o }) => o.in !== false).length;
  if (inOsds > 0 && totalPgs > 0) {
    const replicas = evals.reduce((a, ev) => a + ev.pool.pg_num * poolWidth(ev.pool), 0);
    const per = replicas / inOsds;
    if (per > MAX_PG_PER_OSD) {
      add('TOO_MANY_PGS', WARN, `too many pgs per osd (${per.toFixed(0)} > max ${MAX_PG_PER_OSD})`,
        ['Every PG costs memory and peering time on every OSD that holds it.']);
    }
  }
  // Deliberately absent: a check for pgp_num < pg_num. Ceph has no health check
  // for it (the autoscaler owns that now), and inventing one would break the
  // promise that every name here is one you can grep for. panel-pools.js reports
  // it as our own warning instead, where it is clearly ours.

  // -------------------------------------------------------------- CephFS ---
  for (const fs of daemons.filesystems) {
    if (!fs.up) {
      add('MDS_ALL_DOWN', ERR, `filesystem ${fs.name} has no active MDS`,
        ['The filesystem is offline. RADOS below it is unaffected.']);
    } else if (fs.degraded) {
      // Fewer active ranks than max_mds. FS_DEGRADED is for ranks marked failed or damaged, not modelled here.
      add('MDS_UP_LESS_THAN_MAX', WARN, `filesystem ${fs.name} is online with fewer MDS than max_mds`,
        [`fs ${fs.name} has ${fs.ranksActive} MDS online, but wants ${fs.ranksWanted}`]);
    } else if (fs.standbys === 0) {
      add('MDS_INSUFFICIENT_STANDBY', WARN, `filesystem ${fs.name} has no standby MDS`,
        ['Losing the active MDS takes the filesystem down until one is started.']);
    }
  }

  const status = checks.some((c) => c.severity === ERR) ? ERR
    : checks.length ? WARN : OK;
  return { status, checks, summary: summarise(status, checks) };
}

function summarise(status, checks) {
  if (status === OK) return 'HEALTH_OK';
  return `${status}: ${checks.map((c) => c.summary).join('; ')}`;
}

export { OK, WARN, ERR };
