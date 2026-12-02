import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideCopilotKit } from '@copilotkit/angular';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideCopilotKit({
      runtimeUrl: '/api/copilotkit',
      defaultToolRendering: false,
      enableInspector: false,
    }),
  ],
};
