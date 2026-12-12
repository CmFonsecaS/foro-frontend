import { Location } from '@angular/common';
import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { CategoriaService } from '../../core/services/categoria.service';
import { ForoService } from '../../core/services/foro.service';
import { NotificacionService } from '../../core/services/notificacion.service';
import { sinSoloEspacios } from '../../core/validators/validadores';
import { ErrorCampo } from '../../shared/error-campo';

/**
 * Formulario para publicar un tema nuevo o editar uno propio.
 */
@Component({
  selector: 'app-form-tema',
  imports: [ReactiveFormsModule, RouterLink, ErrorCampo],
  template: `
    <section class="container py-4 py-md-5">
      <div class="row justify-content-center">
        <div class="col-12 col-lg-9 col-xl-8">
          <h1 class="h3 fw-bold mb-1">{{ edicion() ? 'Editar tema' : 'Publicar un nuevo tema' }}</h1>
          <p class="text-body-secondary">Recuerda respetar las <a routerLink="/normas">normas del foro</a>.</p>

          <form class="card shadow-sm" [formGroup]="form" (ngSubmit)="guardar()" novalidate>
            <div class="card-body p-4">
              <div class="row g-3">
                <div class="col-12 col-md-8">
                  <label for="titulo" class="form-label">Título</label>
                  <input id="titulo" class="form-control" formControlName="titulo" required minlength="5" maxlength="200"
                    placeholder="Resume tu tema en una frase"
                    [class.is-invalid]="form.controls.titulo.invalid && form.controls.titulo.touched" />
                  <app-error-campo [control]="form.controls.titulo" etiqueta="El título" />
                </div>
                <div class="col-12 col-md-4">
                  <label for="categoria" class="form-label">Categoría</label>
                  <select id="categoria" class="form-select" formControlName="idCategoria" required
                    [class.is-invalid]="form.controls.idCategoria.invalid && form.controls.idCategoria.touched">
                    <option [ngValue]="null" disabled>Selecciona...</option>
                    @for (c of categorias.categorias(); track c.id) {
                      <option [ngValue]="c.id">{{ c.nombre }}</option>
                    }
                  </select>
                  <app-error-campo [control]="form.controls.idCategoria" etiqueta="La categoría" />
                </div>
                <div class="col-12">
                  <label for="contenido" class="form-label">Contenido</label>
                  <textarea id="contenido" class="form-control" rows="8" formControlName="contenido" required minlength="20" maxlength="4000"
                    placeholder="Desarrolla tu tema: contexto, preguntas, enlaces de referencia..."
                    [class.is-invalid]="form.controls.contenido.invalid && form.controls.contenido.touched"></textarea>
                  <div class="d-flex justify-content-between">
                    <app-error-campo [control]="form.controls.contenido" etiqueta="El contenido" />
                    <small class="text-body-secondary ms-auto">{{ largo() }}/4000</small>
                  </div>
                </div>
              </div>
            </div>
            <div class="card-footer bg-transparent d-flex flex-wrap gap-2 justify-content-end">
              <button type="button" class="btn btn-outline-secondary" (click)="cancelar()">Cancelar</button>
              <button type="submit" class="btn btn-primario" [disabled]="enviando()"><i class="bi me-1" [class]="edicion() ? 'bi-save' : 'bi-send'"></i>{{ edicion() ? 'Guardar cambios' : 'Publicar tema' }}</button>
            </div>
          </form>
        </div>
      </div>
    </section>
  `,
})
export class FormTema implements OnInit {
  /** Presente solo al editar (/temas/:id/editar). */
  readonly id = input<string>();

  protected readonly categorias = inject(CategoriaService);
  private readonly foro = inject(ForoService);
  private readonly location = inject(Location);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly notificaciones = inject(NotificacionService);

  protected readonly edicion = signal(false);
  protected readonly enviando = signal(false);

  protected readonly form = this.fb.group({
    titulo: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(200), sinSoloEspacios()]],
    idCategoria: [null as number | null, [Validators.required]],
    contenido: ['', [Validators.required, Validators.minLength(20), Validators.maxLength(4000), sinSoloEspacios()]],
  });

  private readonly contenido = toSignal(this.form.controls.contenido.valueChanges, { initialValue: '' });
  protected readonly largo = computed(() => (this.contenido() ?? '').length);

  ngOnInit(): void {
    this.categorias.cargar().subscribe({
      next: () => this.preseleccionarCategoria(),
      error: (error) => this.notificaciones.errorApi(error),
    });
    if (this.id()) {
      this.edicion.set(true);
      this.foro.cargarMiContenido().subscribe({
        next: () => this.cargarTema(Number(this.id())),
        error: (error) => this.notificaciones.errorApi(error),
      });
    }
  }

  protected guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notificaciones.aviso('Revisa los campos marcados en rojo.');
      return;
    }
    const v = this.form.getRawValue();
    const datos = {
      titulo: v.titulo ?? '',
      contenido: v.contenido ?? '',
      idCategoria: v.idCategoria as number,
    };

    this.enviando.set(true);
    const solicitud = this.edicion() ? this.foro.editar(Number(this.id()), datos) : this.foro.publicar(datos);
    solicitud.pipe(finalize(() => this.enviando.set(false))).subscribe({
      next: (tema) => {
        this.notificaciones.exito(
          this.edicion() ? 'Los cambios del tema fueron guardados.' : 'Tu tema ya está disponible en el foro.',
        );
        void this.router.navigate(['/temas', tema.id]);
      },
      error: (error) => this.notificaciones.errorApi(error),
    });
  }

  protected cancelar(): void {
    this.location.back();
  }

  private preseleccionarCategoria(): void {
    const categoria = Number(this.route.snapshot.queryParamMap.get('categoria'));
    if (!this.edicion() && this.categorias.buscarPorId(categoria)) {
      this.form.controls.idCategoria.setValue(categoria);
    }
  }

  private cargarTema(id: number): void {
    const p = this.foro.misPublicaciones().find((tema) => tema.id === id);
    if (p?.estado !== 'ACTIVO') {
      this.notificaciones.error('Solo puedes editar tus propios temas activos.');
      void this.router.navigate(['/mis-publicaciones']);
      return;
    }
    this.form.setValue({ titulo: p.titulo, idCategoria: p.idCategoria, contenido: p.contenido });
  }
}
