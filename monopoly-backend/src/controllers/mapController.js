import Map from '../models/Map.js';
import { success, fail } from '../utils/response.js';
import { getLogger } from '../config/logger.js';

const logger = getLogger('controller.map');

const getAllMaps = async (req, res) => {
    try {
        const maps = await Map.find();
        return success(res, { maps });
    } catch (error) {
        logger.error('Error fetching all maps:', error);
        return fail(res, 'INTERNAL_ERROR', error.message, 500);
    }
};

const getMapById = async (req, res) => {
    try {
        const map = await Map.findById(req.params.id);
        if (!map) {
            return fail(res, 'MAP_NOT_FOUND', 'Map not found', 404);
        }
        return success(res, { map });
    } catch (error) {
        logger.error('Error fetching map by id:', error);
        return fail(res, 'INTERNAL_ERROR', error.message, 500);
    }
};

const getDefaultMap = async (req, res) => {
    try {
        const map = await Map.findOne();
        if (!map) {
            return fail(res, 'MAP_NOT_FOUND', 'Map not found, please initialize first', 404);
        }
        return success(res, { map });
    } catch (error) {
        logger.error('Error fetching default map:', error);
        return fail(res, 'INTERNAL_ERROR', error.message, 500);
    }
};

export {
    getAllMaps,
    getMapById,
    getDefaultMap
};
