import EntityDeleteValidation from '../../business-rules/entity-delete-validation';

const ValidateDeleteCompetitionHandler = {
  // Delegates competition delete validation to the business rule
  async validate(id: string): Promise<void> {
    await EntityDeleteValidation.validateCompetitionDelete(id);
  },
};

export default ValidateDeleteCompetitionHandler;
