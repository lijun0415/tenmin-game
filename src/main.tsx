import { render } from 'preact';
import { App } from './shell/App';
import './shell/styles.css';

render(<App />, document.getElementById('app')!);
