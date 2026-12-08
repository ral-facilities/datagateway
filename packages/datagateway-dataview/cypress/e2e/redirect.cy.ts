describe('Redirect', () => {
  beforeEach(() => {
    cy.login();
  });

  describe('DOI Redirect', () => {
    it('should redirect to correct page if valid id', () => {
      cy.visit('/doi-redirect/LILS/investigation/8');

      cy.url().should(
        'include',
        '/browse/instrument/2/facilityCycle/8/investigation/8/dataset'
      );
    });

    it('should redirect to login if redirect request errors', () => {
      cy.visit('/doi-redirect/LILS/investigation/100000000000');

      cy.url().should('include', '/login');
    });

    it('should redirect to homepage if redirect request errors when logged in', () => {
      cy.login({ username: 'root', password: 'pw', mechanism: 'simple' });
      cy.visit('/doi-redirect/LILS/investigation/100000000000');

      cy.url().should('include', '/datagateway');
    });
  });

  describe('Generic Redirect: DLS', () => {
    it('should redirect to correct page given a redirect URL (DLS visit id redirect)', () => {
      cy.visit('/redirect/DLS/investigation/visitId/70');

      cy.url().should(
        'include',
        '/browse/proposal/INVESTIGATION%201/investigation/1/dataset'
      );
    });

    it('should redirect to correct page given a redirect URL (DLS dataset redirect)', () => {
      cy.visit('/redirect/DLS/dataset/id/1');

      cy.url().should(
        'include',
        '/browse/proposal/INVESTIGATION%201/investigation/1/dataset/1/datafile'
      );
    });

    it('should redirect to correct page given a redirect URL (DLS datafile redirect)', () => {
      cy.visit('/redirect/DLS/datafile/id/1');

      cy.url().should(
        'include',
        '/browse/proposal/INVESTIGATION%202/investigation/2/dataset/2/datafile?filters=%7B%22name%22%3A%7B%22value%22%3A%22Datafile+1%22%2C%22type%22%3A%22exact%22%7D%7D'
      );
    });

    it('should redirect to login if redirect request errors', () => {
      cy.visit('/redirect/DLS/investigation/visitId/INVALID');

      cy.url().should('include', '/login');
    });

    it('should redirect to homepage if redirect request errors when logged in', () => {
      cy.login({ username: 'root', password: 'pw', mechanism: 'simple' });
      cy.visit('/redirect/DLS/investigation/visitId/INVALID');

      cy.url().should('include', '/datagateway');
    });
  });

  describe('Generic Redirect: ISIS', () => {
    it('should redirect to correct page given a redirect URL (ISIS investigation redirect)', () => {
      cy.visit('/redirect/ISIS/investigation/id/8');

      cy.url().should(
        'include',
        '/browse/instrument/2/facilityCycle/8/investigation/8/dataset'
      );
    });

    it('should redirect to correct page given a redirect URL (ISIS dataset redirect)', () => {
      cy.visit('/redirect/ISIS/dataset/id/8');

      cy.url().should(
        'include',
        '/browse/instrument/2/facilityCycle/8/investigation/8/dataset/8/datafile'
      );
    });

    it('should redirect to correct page given a redirect URL (ISIS datafile redirect)', () => {
      cy.visit('/redirect/ISIS/datafile/id/8');

      cy.url().should(
        'include',
        '/browse/instrument/8/facilityCycle/1/investigation/9/dataset/9/datafile?filters=%7B%22name%22%3A%7B%22value%22%3A%22Datafile+8%22%2C%22type%22%3A%22exact%22%7D%7D'
      );
    });
  });

  describe('Generic Redirect: LILS', () => {
    it('should redirect to correct page given a redirect URL (LILS investigation redirect)', () => {
      cy.visit('/redirect/LILS/investigation/id/1');

      cy.url().should('include', '/browse/investigation/1/dataset');
    });

    it('should redirect to correct page given a redirect URL (LILS dataset redirect)', () => {
      cy.visit('/redirect/LILS/dataset/id/1');

      cy.url().should('include', '/browse/investigation/1/dataset/1/datafile');
    });

    it('should redirect to correct page given a redirect URL (LILS datafile redirect)', () => {
      cy.visit('/redirect/LILS/datafile/id/1');

      cy.url().should(
        'include',
        '/browse/investigation/2/dataset/2/datafile?filters=%7B%22name%22%3A%7B%22value%22%3A%22Datafile+1%22%2C%22type%22%3A%22exact%22%7D%7D'
      );
    });
  });
});
