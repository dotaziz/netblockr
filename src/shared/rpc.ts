export type MainRPC = {
  requests: {
    getConfig: {
      params: void;
      response: {
        enabled: boolean;
        hostsEnabled: boolean;
        enabledExtensions: string[];
        dnsMode: string;
        dnsProvider: string;
        customDns: { primary: string; secondary: string };
        whitelist: { id: number; domain: string; addedAt?: string; reason?: string }[];
        lastUpdate: string;
        schedulesEnabled: boolean;
        backupBeforeChanges: boolean;
        schedules: {
          id: string;
          name: string;
          startTime: string;
          endTime: string;
          days: string[];
          action: {
            type: 'profile' | 'category';
            profileId?: string;
            profileConfig?: { hostsEnabled: boolean; extensions: string[]; dnsProvider: string; dnsMode: string };
            category?: string;
          };
          enabled: boolean;
        }[];
      };
    };
    saveConfig: {
      params: {
        enabled: boolean;
        hostsEnabled: boolean;
        enabledExtensions: string[];
        dnsMode: string;
        dnsProvider: string;
        customDns: { primary: string; secondary: string };
        whitelist: { id: number; domain: string; addedAt?: string; reason?: string }[];
        schedulesEnabled: boolean;
        backupBeforeChanges: boolean;
        schedules: {
          id: string;
          name: string;
          startTime: string;
          endTime: string;
          days: string[];
          action: {
            type: 'profile' | 'category';
            profileId?: string;
            profileConfig?: { hostsEnabled: boolean; extensions: string[]; dnsProvider: string; dnsMode: string };
            category?: string;
          };
          enabled: boolean;
        }[];
      };
      response: {
        success: boolean;
        error?: string;
      };
    };
    applyConfig: {
      params: void;
      response: {
        success: boolean;
        error?: string;
      };
    };
    checkPermission: {
      params: void;
      response: {
        writable: boolean;
      };
    };
    getSystemInfo: {
      params: void;
      response: {
        name: string;
        platform: string;
        bunVersion: string;
        ebVersion: string;
      };
    };
    getLogs: {
      params: void;
      response: {
        id: number;
        timestamp: string;
        type: string;
        message: string;
        user: string;
      }[];
    };
    addLog: {
      params: {
        type: string;
        message: string;
        user?: string;
      };
      response: {
        success: boolean;
      };
    };
    restoreOriginalHosts: {
      params: void;
      response: {
        success: boolean;
        error?: string;
      };
    };
    setAutostart: {
      params: { enabled: boolean };
      response: {
        success: boolean;
        error?: string;
      };
    };
  };
  messages: {
    log: {
      text: string;
    };
  };
};
