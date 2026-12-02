import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly THEME_KEY = 'bumarni_theme_preference';
  public isDarkMode: boolean = true;

  constructor() {
    this.loadInitialTheme();
  }

  public loadInitialTheme(): void {
    const savedTheme = localStorage.getItem(this.THEME_KEY);
    if (savedTheme !== null) {
      this.isDarkMode = savedTheme === 'dark';
    } else {
      this.isDarkMode = true;
    }
    this.applyTheme();
  }

  public toggleTheme(isLightMode?: boolean): void {
    if (typeof isLightMode === 'boolean') {
      this.isDarkMode = !isLightMode;
    } else {
      this.isDarkMode = !this.isDarkMode;
    }
    localStorage.setItem(this.THEME_KEY, this.isDarkMode ? 'dark' : 'light');
    this.applyTheme();
  }

  private applyTheme(): void {
    document.body.classList.toggle('dark', this.isDarkMode);
    document.body.classList.toggle('light', !this.isDarkMode);
  }
}