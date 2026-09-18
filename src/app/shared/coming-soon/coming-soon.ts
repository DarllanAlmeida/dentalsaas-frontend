import { Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-coming-soon',
  imports: [MatIconModule],
  templateUrl: './coming-soon.html',
  styleUrl: './coming-soon.scss',
})
export class ComingSoon {
  private readonly route = inject(ActivatedRoute);

  readonly icon = (this.route.snapshot.data['icon'] as string) ?? 'construction';
  readonly description =
    (this.route.snapshot.data['description'] as string) ??
    'Esta sección está en construcción y llegará en una próxima iteración.';
}
