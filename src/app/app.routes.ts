import { Routes } from '@angular/router';
import { HabitsPage } from './habits/habits-page';
import { HeatmapPage } from './heatmap/heatmap-page';

export const routes: Routes = [
  { path: '', component: HabitsPage, title: 'Habits' },
  { path: 'calendar', component: HeatmapPage, title: 'Calendar' },
  { path: '**', redirectTo: '' },
];
