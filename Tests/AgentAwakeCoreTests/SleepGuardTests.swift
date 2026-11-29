import XCTest
@testable import AgentAwakeCore

final class FakeRunner: SleepSettingRunner {
    var calls: [Bool] = []
    var failOff = false
    var slept = 0
    func setSleepDisabled(_ on: Bool) -> Bool {
        if !on && failOff { return false }
        calls.append(on); return true
    }
    var sleepOK = true
    func sleepNow() -> Bool { slept += 1; return sleepOK }
}
final class FakeLid: ClamshellReading {
    var closed: Bool? = false, causesSleep: Bool? = true
    func isClosed() -> Bool? { closed }
    func closedCausesSleep() -> Bool? { causesSleep }
}
final class FakePowerState: PowerStateReading {
    var s = PowerState(onBattery: false, batteryPercent: 80, thermalHot: false)
    func read() -> PowerState { s }
}
final class FakeController: SleepControlling {
    var acquires = 0, releases = 0
    var result: (Bool, String?) = (true, nil)
    func acquire(lease: Double, completion: @escaping (Bool, String?) -> Void) { acquires += 1; completion(result.0, result.1) }
    func release() { releases += 1 }
}

final class SleepGuardTests: XCTestCase {
    var t = 1000.0
    let marker = NSTemporaryDirectory() + "sw-marker-\(UUID().uuidString)"
    let lid = FakeLid()
    var later: [() -> Void] = []
    func make() -> (SleepGuard, FakeRunner, FakePowerState) {
        let r = FakeRunner(), p = FakePowerState()
        return (SleepGuard(runner: r, power: p, lid: lid, markerPath: marker, after: { _, f in self.later.append(f) },
                           now: { self.t }), r, p)
    }
    func settle() { t += SleepGuard.settle; let l = later; later = []; l.forEach { $0() } }

    func testReleaseWithLidClosedSleepsTheMac() {
        let (g, r, p) = make()
        XCTAssertTrue(g.acquire(lease: 60).ok)
        lid.closed = true
        p.s = PowerState(onBattery: true, batteryPercent: 9, thermalHot: false)
        g.tick(); settle()
        XCTAssertEqual(r.slept, 1, "macOS won't sleep on its own: the lid closed while the setting was on")
    }

    func testNoSleepWithLidOpenOrExternalDisplay() {
        let (g, r, _) = make()
        XCTAssertTrue(g.acquire(lease: 60).ok); g.release(); settle()
        lid.closed = true; lid.causesSleep = false   // closed with an external display: a desk setup
        XCTAssertTrue(g.acquire(lease: 60).ok); g.release(); settle()
        XCTAssertEqual(r.slept, 0)
    }

    func testReacquiredBeforeSettleDoesNotSleep() {
        let (g, r, _) = make()
        lid.closed = true
        XCTAssertTrue(g.acquire(lease: 60).ok); g.release()
        XCTAssertTrue(g.acquire(lease: 60).ok); settle()
        XCTAssertEqual(r.slept, 0)
    }
    /// Advance the clock and run one helper tick (5 s apart in production).
    func tickAt(_ g: SleepGuard, _ dt: Double) { t += dt; g.tick() }

    func testStaleCausesSleepFalseAtTwoSecondsSleepsOnceAtSeven() {
        let (g, r, _) = make()
        XCTAssertTrue(g.acquire(lease: 60).ok)
        lid.closed = true; lid.causesSleep = false
        g.release()
        t += 2; settle()
        XCTAssertEqual(r.slept, 0)
        lid.causesSleep = true
        tickAt(g, 5)
        XCTAssertEqual(r.slept, 1)
        tickAt(g, 5); tickAt(g, 5)
        XCTAssertEqual(r.slept, 1, "done once it slept")
    }

    func testLidOpensBeforeFirstAttemptNoSleep() {
        let (g, r, _) = make()
        XCTAssertTrue(g.acquire(lease: 60).ok)
        lid.closed = true
        g.release()
        lid.closed = false
        settle()
        tickAt(g, 5)
        XCTAssertEqual(r.slept, 0)
    }

    func testLidOpensDuringRetriesStopsThem() {
        let (g, r, _) = make()
        XCTAssertTrue(g.acquire(lease: 60).ok)
        lid.closed = true; lid.causesSleep = false
        g.release(); settle()
        lid.closed = false
        tickAt(g, 5)
        lid.closed = true; lid.causesSleep = true   // closed again: not owed a sleep by the old session
        tickAt(g, 5); tickAt(g, 5)
        XCTAssertEqual(r.slept, 0)
    }

    func testReleaseWithLidOpenThenCloseDoesNotSleep() {
        let (g, r, _) = make()
        XCTAssertTrue(g.acquire(lease: 60).ok)
        g.release()
        lid.closed = true
        settle(); tickAt(g, 5)
        XCTAssertEqual(r.slept, 0)
    }

    func testNoAttemptBeforeSettleEvenIfTickRunsFirst() {
        let (g, r, _) = make()
        XCTAssertTrue(g.acquire(lease: 60).ok)
        lid.closed = true
        g.release()
        tickAt(g, 1)
        XCTAssertEqual(r.slept, 0, "tick right after release must wait out the settle time")
        tickAt(g, 1)
        XCTAssertEqual(r.slept, 1)
    }

    func testStaleCallbackFromEarlierReleaseIsIgnored() {
        let (g, r, _) = make()
        lid.closed = true
        XCTAssertTrue(g.acquire(lease: 60).ok); g.release()
        XCTAssertTrue(g.acquire(lease: 60).ok)
        t += 1.5
        g.release()
        let l = later; later = []
        t += 2   // now past the newer release's settle deadline
        l.first?()   // first release's callback, stale: only the generation check stops it
        XCTAssertEqual(r.slept, 0)
        l.dropFirst().forEach { $0() }
        XCTAssertEqual(r.slept, 1)
    }

    func testExternalDisplayNeverSleepsAndGivesUpAfterWindow() {
        let (g, r, _) = make()
        XCTAssertTrue(g.acquire(lease: 60).ok)
        lid.closed = true; lid.causesSleep = false
        g.release(); settle()
        var logs: [String] = []
        g.log = { logs.append($0) }
        for _ in 0..<14 { tickAt(g, 5) }
        XCTAssertEqual(r.slept, 0)
        XCTAssertTrue(logs.last?.contains("gave up") == true, "\(logs)")
        lid.causesSleep = true; tickAt(g, 5)   // window is over: no late sleep
        XCTAssertEqual(r.slept, 0)
    }

    func testCrashRecoveryWithLidClosedSleeps() {
        let (g1, _, _) = make()
        XCTAssertTrue(g1.acquire(lease: 60).ok)
        let (g2, r2, _) = make()
        lid.closed = true
        g2.recoverFromCrash(); settle()
        XCTAssertEqual(r2.calls, [false])
        XCTAssertEqual(r2.slept, 1)
    }

    func testReleaseWhenAlreadyOffWithLidClosedSleeps() {
        let (g, r, _) = make()
        lid.closed = true
        g.release(); settle()
        XCTAssertEqual(r.calls, [], "no pmset call when the setting was already off")
        XCTAssertEqual(r.slept, 1)
    }

    func testFailedSleepnowIsRetried() {
        let (g, r, _) = make()
        r.sleepOK = false
        lid.closed = true
        g.release(); settle()
        r.sleepOK = true
        tickAt(g, 5)
        XCTAssertEqual(r.slept, 2)
        tickAt(g, 5)
        XCTAssertEqual(r.slept, 2)
    }

    override func tearDown() { try? FileManager.default.removeItem(atPath: marker) }

    func testLeaseExpiryRestoresSleepAndRenewalKeepsItOff() {
        let (g, r, _) = make()
        XCTAssertTrue(g.acquire(lease: 60).ok)
        t += 50; XCTAssertTrue(g.acquire(lease: 60).ok)
        XCTAssertEqual(r.calls, [true], "renewal must not re-run pmset")
        t += 50; g.tick(); XCTAssertTrue(g.isHolding)
        t += 20; g.tick(); XCTAssertFalse(g.isHolding)
        XCTAssertEqual(r.calls, [true, false])
        XCTAssertFalse(FileManager.default.fileExists(atPath: marker))
    }

    func testClientCannotRequestLongerThanMaxLease() {
        let (g, _, _) = make()
        XCTAssertTrue(g.acquire(lease: 1_000_000).ok)
        t += SleepGuard.maxLease + 1; g.tick()
        XCTAssertFalse(g.isHolding)
    }

    func testLowBatteryRefusesAndRollsBack() {
        let (g, r, p) = make()
        XCTAssertTrue(g.acquire(lease: 60).ok)
        p.s = PowerState(onBattery: true, batteryPercent: 10, thermalHot: false)
        XCTAssertEqual(g.tick(), "battery at 10%")
        XCTAssertFalse(g.isHolding)
        XCTAssertFalse(g.acquire(lease: 60).ok)
        XCTAssertEqual(r.calls, [true, false])
        p.s = PowerState(onBattery: false, batteryPercent: 5, thermalHot: false)  // on AC: fine
        XCTAssertTrue(g.acquire(lease: 60).ok)
    }

    func testHeatRefuses() {
        let (g, _, p) = make()
        p.s = PowerState(onBattery: false, batteryPercent: 90, thermalHot: true)
        XCTAssertFalse(g.acquire(lease: 60).ok)
        XCTAssertFalse(g.isHolding)
    }

    func testRestartUndoesWhatCrashedHelperLeftBehind() {
        let (g1, _, _) = make()
        XCTAssertTrue(g1.acquire(lease: 60).ok)           // "crash": g1 is abandoned, marker remains
        let (g2, r2, _) = make()
        g2.recoverFromCrash()
        XCTAssertEqual(r2.calls, [false])
        XCTAssertFalse(FileManager.default.fileExists(atPath: marker))
    }

    func testNoMarkerMeansUserOwnSettingIsLeftAlone() {
        let (g, r, _) = make()
        g.recoverFromCrash()
        XCTAssertTrue(r.calls.isEmpty)
    }

    func testFailedRestoreIsRetried() {
        let (g, r, _) = make()
        XCTAssertTrue(g.acquire(lease: 5).ok)
        r.failOff = true
        t += 10; g.tick(); XCTAssertTrue(g.isHolding)
        r.failOff = false
        g.tick(); XCTAssertFalse(g.isHolding)
    }

    func testFailedCrashRecoveryIsRetriedByTickThenSleeps() {
        let (g1, _, _) = make()
        XCTAssertTrue(g1.acquire(lease: 60).ok)
        let (g2, r2, _) = make()
        lid.closed = true
        r2.failOff = true
        g2.recoverFromCrash(); settle()
        XCTAssertTrue(FileManager.default.fileExists(atPath: marker), "marker stays until the restore works")
        XCTAssertEqual(r2.slept, 0)
        r2.failOff = false
        tickAt(g2, 5); settle()
        XCTAssertEqual(r2.calls, [false])
        XCTAssertFalse(FileManager.default.fileExists(atPath: marker))
        tickAt(g2, 5)
        XCTAssertEqual(r2.slept, 1)
    }
}

final class LidGuardTests: XCTestCase {
    func testRenewsWhileWantedAndReleasesOnce() {
        let c = FakeController(), n = FakeNotifier()
        let g = LidGuard(controller: c, notifier: n)
        g.update(wanted: true); g.tick(); g.tick()
        XCTAssertEqual(c.acquires, 3)
        g.update(wanted: false); g.update(wanted: false); g.tick()
        XCTAssertEqual(c.releases, 1); XCTAssertEqual(c.acquires, 3)
    }

    func testDenialPingsOncePerEpisodeAndRecovers() {
        let c = FakeController(), n = FakeNotifier()
        c.result = (false, "battery at 9%")
        let g = LidGuard(controller: c, notifier: n)
        g.update(wanted: true); g.tick(); g.tick()
        XCTAssertEqual(n.sent.count, 1)
        XCTAssertTrue(n.sent[0].1.contains("battery at 9%"))
        c.result = (true, nil); g.tick()
        c.result = (false, "battery at 9%"); g.tick()
        XCTAssertEqual(n.sent.count, 2)
    }
}
