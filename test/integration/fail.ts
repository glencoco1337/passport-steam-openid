import chai, { expect } from 'chai';
import chaiHttp from 'chai-http';
import express from 'express';
import { Passport } from 'passport';

import { SteamOpenIdStrategy } from '../../src';
import { SUCCESSFUL_QUERY } from './setup/data';

chai.use(chaiHttp);

describe('useFail Integration Test', () => {
  /**
   * Uses its own passport instance, so the strategy
   * registered by the shared server is not replaced.
   */
  function createServer(useFail: boolean) {
    const passport = new Passport();
    passport.use(
      new SteamOpenIdStrategy({
        profile: false,
        returnURL: '/auth/steam',
        useFail,
      }),
    );

    const app = express();
    app.set('env', 'test');
    app.get(
      '/auth/steam',
      passport.authenticate('steam-openid', { failureRedirect: '/login' }),
    );
    app.get('/plain', passport.authenticate('steam-openid'));
    return app;
  }

  // Fails validation before any request to steam is made.
  const invalidQuery = { ...SUCCESSFUL_QUERY, 'openid.sig': '' };

  it('Rejected login follows failureRedirect', async () => {
    const res = await chai
      .request(createServer(true))
      .get('/auth/steam')
      .query(invalidQuery)
      .redirects(0);

    expect(res.status).equal(302);
    expect(res.header.location).equal('/login');
  });

  it('Rejected login responds with 401 without failureRedirect', async () => {
    const res = await chai
      .request(createServer(true))
      .get('/plain')
      .query(invalidQuery)
      .redirects(0);

    expect(res.status).equal(401);
  });

  it('Rejected login is an error by default', async () => {
    const res = await chai
      .request(createServer(false))
      .get('/auth/steam')
      .query(invalidQuery)
      .redirects(0);

    expect(res.status).equal(500);
  });
});
