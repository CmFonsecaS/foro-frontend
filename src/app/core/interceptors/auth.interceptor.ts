import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { AuthService } from '../services/auth.service';
import { NotificacionService } from '../services/notificacion.service';

/**
 * Patrón INTERCEPTOR: agrega el token JWT a cada solicitud y cierra la sesión
 * cuando un microservicio responde 401 (token vencido o inválido).
 */
export const authInterceptor: HttpInterceptorFn = (solicitud, siguiente) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const notificaciones = inject(NotificacionService);

  const publica = solicitud.url.startsWith('/api/auth/');
  const token = publica ? null : auth.token();
  const conToken = token ? solicitud.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : solicitud;

  return siguiente(conToken).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && !publica && auth.autenticado()) {
        const volver = router.url;
        auth.logout();
        notificaciones.aviso('Tu sesión expiró. Inicia sesión nuevamente.', 'Sesión finalizada');
        void router.navigate(['/login'], { queryParams: { volver } });
      }
      return throwError(() => error);
    }),
  );
};
