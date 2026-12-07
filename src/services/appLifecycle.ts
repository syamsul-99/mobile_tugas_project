import { AppState, type AppStateStatus } from 'react-native';
import { Observable, distinctUntilChanged } from 'rxjs';

/**
 * Stream AppState berbasis RxJS untuk menangani transisi foreground/background.
 * Listener selalu dilepas saat unsubscribe agar bebas memory leak.
 */
export function createAppStateStream(): Observable<AppStateStatus> {
  return new Observable<AppStateStatus>((subscriber) => {
    const initial = AppState.currentState;
    if (initial) subscriber.next(initial as AppStateStatus);
    const subscription = AppState.addEventListener('change', (nextState) => {
      subscriber.next(nextState);
    });
    return () => {
      subscription.remove();
    };
  }).pipe(distinctUntilChanged());
}
