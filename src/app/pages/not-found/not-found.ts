
import { Component, ElementRef, AfterViewInit, OnDestroy, ViewChild } from '@angular/core';
import lottie, { AnimationItem } from 'lottie-web';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  templateUrl: './not-found.html',
  styleUrl: './not-found.scss',
})
export class NotFound implements AfterViewInit, OnDestroy {

  @ViewChild('animationContainer')
  animationContainer!: ElementRef;

  private animation!: AnimationItem;

  ngAfterViewInit(): void {
    this.animation = lottie.loadAnimation({
      container: this.animationContainer.nativeElement,
      renderer: 'svg',
      loop: true,
      autoplay: true,
      path: 'assets/animations/404.json'
    });
  }

  ngOnDestroy(): void {
    this.animation?.destroy();
  }
}
