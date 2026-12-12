import type { ApiClient } from 'jellyfin-apiclient';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { UserSettings } from './userSettings';

const mocks = vi.hoisted(() => ({
    legacyClient: { serverId: () => 'server-id' },
    sdk: { basePath: 'https://server.example' },
    getApi: vi.fn(),
    getDisplayPreferenceApi: vi.fn(),
    updateDisplayPreferences: vi.fn(),
    query: vi.fn(),
    getDisplayPreferencesQuery: vi.fn(),
    appGet: vi.fn(),
    appSet: vi.fn()
}));

vi.mock('lib/jellyfin-apiclient', () => ({
    ServerConnections: { getApi: mocks.getApi }
}));
vi.mock('@jellyfin/sdk/lib/utils/api/display-preference-api', () => ({
    getDisplayPreferenceApi: mocks.getDisplayPreferenceApi
}));
vi.mock('hooks/api/useDisplayPreferences', () => ({ getDisplayPreferencesQuery: mocks.getDisplayPreferencesQuery }));
vi.mock('utils/query/queryClient', () => ({
    queryClient: { query: mocks.query }
}));
vi.mock('scripts/settings/appSettings', () => ({ default: { get: mocks.appGet, set: mocks.appSet } }));
vi.mock('scripts/browser', () => ({ default: {} }));

beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    mocks.getApi.mockReturnValue(mocks.sdk);
    mocks.getDisplayPreferenceApi.mockReturnValue({ updateDisplayPreferences: mocks.updateDisplayPreferences });
    mocks.query.mockResolvedValue({ CustomPrefs: {} });
    mocks.updateDisplayPreferences.mockResolvedValue(undefined);
});

afterEach(() => {
    vi.useRealTimers();
});

describe('user settings persistence', () => {
    test.each([true, false])('saves display preferences after binding by server ID: %s', async (bindByServerId) => {
        const settings = new UserSettings();
        await settings.setUserInfo('user-id', bindByServerId ? 'server-id' : mocks.legacyClient as unknown as ApiClient);

        expect(mocks.getDisplayPreferencesQuery).toHaveBeenCalledWith(mocks.sdk, {
            displayPreferencesId: 'usersettings',
            client: 'emby',
            userId: 'user-id'
        });

        settings.set('theme', 'dark');
        vi.advanceTimersByTime(50);

        expect(mocks.getApi).toHaveBeenLastCalledWith('server-id');
        expect(mocks.getDisplayPreferenceApi).toHaveBeenCalledWith(mocks.sdk);
        expect(mocks.updateDisplayPreferences).toHaveBeenCalledWith({
            displayPreferencesId: 'usersettings',
            displayPreferencesDto: { CustomPrefs: { theme: 'dark' } },
            userId: 'user-id',
            client: 'emby'
        });
    });
});
