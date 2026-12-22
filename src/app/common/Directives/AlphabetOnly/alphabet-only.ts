import { Directive, HostListener } from '@angular/core';

@Directive({
  selector: '[appAlphabetOnly]',
  standalone: true
})
export class AlphabetOnly {

  constructor() {}

  // Prevent invalid key press
  @HostListener('keypress', ['$event'])
  onKeyPress(event: KeyboardEvent): void {

    const pattern = /^[a-zA-Z ]$/;
    const inputChar = event.key;
    if (!pattern.test(inputChar)) {
      event.preventDefault();
    }
  }

  // Prevent paste invalid text
  @HostListener('input', ['$event'])
  onInputChange(event: Event): void {

    const input = event.target as HTMLInputElement;

    input.value = input.value.replace(/[^a-zA-Z ]/g, '');
  }
}