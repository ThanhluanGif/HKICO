import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLocalDeviceInfo,
  classifyDeviceTier,
  evaluateDeviceSlotConflict,
  getDeviceSlotLabelVi,
  isDisplacedByRemoteSlot,
} from './deviceSession';

test('classifyDeviceTier separates mobile/tablet from desktop accurately', () => {
  assert.equal(
    classifyDeviceTier(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15',
      5,
      390
    ),
    'mobile_tablet'
  );
  assert.equal(
    classifyDeviceTier(
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile',
      5,
      412
    ),
    'mobile_tablet'
  );
  // iPadOS Safari reports Macintosh UA with multi-touch > 1
  assert.equal(
    classifyDeviceTier(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15',
      5,
      1024
    ),
    'mobile_tablet'
  );
  assert.equal(
    classifyDeviceTier(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/122.0.0.0 Safari/537.36',
      0,
      1440
    ),
    'desktop'
  );
  assert.equal(
    classifyDeviceTier(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/122.0.0.0',
      0,
      1440
    ),
    'desktop'
  );
});

test('buildLocalDeviceInfo returns clean Vietnamese label and bounded length', () => {
  const win = buildLocalDeviceInfo(
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/122.0.0.0 Safari/537.36',
    0,
    1440
  );
  assert.equal(win.slotType, 'desktop');
  assert.equal(win.platformLabel, 'Windows PC/Laptop');
  assert.equal(win.deviceLabel, 'Windows PC/Laptop · Google Chrome');
  assert.equal(getDeviceSlotLabelVi('desktop'), 'Laptop / Máy tính bàn');
  assert.equal(getDeviceSlotLabelVi('mobile_tablet'), 'Điện thoại / Tablet');
});

test('evaluateDeviceSlotConflict detects different deviceId on the same tier', () => {
  assert.deepEqual(
    evaluateDeviceSlotConflict({
      existingSlot: null,
      localDeviceId: 'dev_aaa',
    }),
    { status: 'clear' }
  );

  assert.deepEqual(
    evaluateDeviceSlotConflict({
      existingSlot: {
        deviceId: 'dev_aaa',
        sessionNonce: 'nonce_1',
        deviceLabel: 'Windows PC · Chrome',
        signedInAt: '2026-12-01T10:00:00.000Z',
      },
      localDeviceId: 'dev_aaa',
    }),
    { status: 'clear' }
  );

  const conflict = evaluateDeviceSlotConflict({
    existingSlot: {
      deviceId: 'dev_bbb',
      sessionNonce: 'nonce_2',
      deviceLabel: 'MacBook / macOS · Safari',
      signedInAt: '2026-12-01T09:00:00.000Z',
    },
    localDeviceId: 'dev_aaa',
  });
  assert.equal(conflict.status, 'conflict');
  if (conflict.status === 'conflict') {
    assert.equal(conflict.activeDeviceLabel, 'MacBook / macOS · Safari');
  }
});

test('isDisplacedByRemoteSlot triggers only after claim when remote device or nonce changes', () => {
  assert.equal(
    isDisplacedByRemoteSlot({
      remoteSlot: { deviceId: 'dev_other', sessionNonce: 'n2' },
      localDeviceId: 'dev_me',
      localSessionNonce: 'n1',
      hasClaimed: false,
    }),
    false
  );

  assert.equal(
    isDisplacedByRemoteSlot({
      remoteSlot: { deviceId: 'dev_me', sessionNonce: 'n1' },
      localDeviceId: 'dev_me',
      localSessionNonce: 'n1',
      hasClaimed: true,
    }),
    false
  );

  assert.equal(
    isDisplacedByRemoteSlot({
      remoteSlot: { deviceId: 'dev_other', sessionNonce: 'n2' },
      localDeviceId: 'dev_me',
      localSessionNonce: 'n1',
      hasClaimed: true,
    }),
    true
  );

  assert.equal(
    isDisplacedByRemoteSlot({
      remoteSlot: { deviceId: 'dev_me', sessionNonce: 'n2' },
      localDeviceId: 'dev_me',
      localSessionNonce: 'n1',
      hasClaimed: true,
    }),
    true
  );

  assert.equal(
    isDisplacedByRemoteSlot({
      remoteSlot: null,
      localDeviceId: 'dev_me',
      localSessionNonce: 'n1',
      hasClaimed: true,
    }),
    true
  );
});
