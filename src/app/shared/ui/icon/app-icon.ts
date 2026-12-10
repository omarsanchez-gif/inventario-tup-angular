import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type AppIconName =
  | 'activate'
  | 'close'
  | 'dashboard'
  | 'deactivate'
  | 'delete'
  | 'view'
  | 'retry'
  | 'download'
  | 'document-add'
  | 'document'
  | 'edit'
  | 'logout'
  | 'maintenance'
  | 'menu'
  | 'next'
  | 'permissions'
  | 'previous'
  | 'settings'
  | 'user-plus'
  | 'return'
  | 'users';

@Component({
  selector: 'app-icon',
  templateUrl: './app-icon.html',
  styleUrl: './app-icon.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppIcon {
  readonly name = input.required<AppIconName>();
}
